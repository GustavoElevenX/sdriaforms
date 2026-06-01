import { addHours } from "date-fns";
import { getSupabaseAdmin } from "../integrations/supabase";
import { autoReplyBlockedStatuses, followUpEligibleStatuses } from "./constants";
import { parseLeadFormMessage } from "./parser";
import { scoreLead } from "./scoring";
import type { Lead, LeadFormFields, LeadStatus } from "./types";

export function requireSupabase() {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error("Supabase service credentials are not configured.");
  }
  return supabase;
}

export async function createOrUpdateLeadFromMessage(rawMessage: string, fromPhone: string) {
  const supabase = requireSupabase();
  const parsed = parseLeadFormMessage(rawMessage);
  const phone = parsed.phone_number ?? fromPhone;
  const scoring = scoreLead(parsed);

  const { data: existing } = await supabase
    .from("leads")
    .select("*")
    .eq("phone_number", phone)
    .maybeSingle();

  const shouldScheduleFollowUp =
    !existing ||
    existing.status === "new" ||
    (followUpEligibleStatuses.includes(existing.status) && !autoReplyBlockedStatuses.includes(existing.status));

  const payload = {
    ...parsed,
    phone_number: phone,
    raw_form_message: parsed.raw_message,
    score: scoring.score,
    score_label: scoring.score_label,
    status: existing?.status ?? "new",
    last_message_at: new Date().toISOString(),
    next_followup_at: shouldScheduleFollowUp ? addHours(new Date(), 2).toISOString() : existing?.next_followup_at ?? null,
  };

  const { data: lead, error } = existing
    ? await supabase.from("leads").update(payload).eq("id", existing.id).select("*").single()
    : await supabase.from("leads").insert(payload).select("*").single();

  if (error) throw error;

  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .upsert(
      {
        lead_id: lead.id,
        whatsapp_phone_number: phone,
        status: "open",
        ai_enabled: true,
      },
      { onConflict: "lead_id" },
    )
    .select("*")
    .single();

  if (conversationError) throw conversationError;

  return { lead: lead as Lead, conversation, parsed: parsed as LeadFormFields };
}

export async function saveMessage(input: {
  leadId: string;
  conversationId?: string;
  senderType: "lead" | "ai" | "human" | "system";
  content: string;
  whatsappMessageId?: string;
  rawPayload?: unknown;
}) {
  const supabase = requireSupabase();

  if (input.whatsappMessageId) {
    const { data: duplicate } = await supabase
      .from("messages")
      .select("id")
      .eq("whatsapp_message_id", input.whatsappMessageId)
      .maybeSingle();
    if (duplicate) return { duplicate: true, data: duplicate };
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      lead_id: input.leadId,
      conversation_id: input.conversationId,
      sender_type: input.senderType,
      content: input.content,
      whatsapp_message_id: input.whatsappMessageId,
      raw_payload: input.rawPayload,
    })
    .select("*")
    .single();

  if (error) throw error;
  return { duplicate: false, data };
}

export async function updateLeadStatus(leadId: string, status: LeadStatus, extra: Record<string, unknown> = {}) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from("leads")
    .update({ status, ...extra, updated_at: new Date().toISOString() })
    .eq("id", leadId);
  if (error) throw error;
}

export async function getLeadContext(leadId: string) {
  const supabase = requireSupabase();
  const [{ data: lead, error: leadError }, { data: messages, error: messagesError }] = await Promise.all([
    supabase.from("leads").select("*").eq("id", leadId).single(),
    supabase
      .from("messages")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: true })
      .limit(30),
  ]);

  if (leadError) throw leadError;
  if (messagesError) throw messagesError;
  return { lead: lead as Lead, messages: messages ?? [] };
}
