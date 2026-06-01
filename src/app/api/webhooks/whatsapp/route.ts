import { NextRequest, NextResponse } from "next/server";
import {
  autoReplyBlockedStatuses,
  followUpEligibleStatuses,
  MAIN_HUMAN_PHONE,
  meetingTimeFormatFallbackMessage,
  preReservedMeetingMessage,
} from "@/lib/redde/constants";
import { buildHumanAlert } from "@/lib/redde/messages";
import { createOrUpdateLeadFromMessage, requireSupabase, saveMessage, updateLeadStatus } from "@/lib/redde/repository";
import { extractWhatsAppTextMessages, sendWhatsAppMessage } from "@/lib/integrations/whatsapp";
import { generateAiReply } from "@/lib/redde/ai";
import { extractMeetingSuggestion, hasVagueMeetingTime } from "@/lib/redde/scheduling";
import { checkMeetingAvailability } from "@/lib/redde/availability";
import { hasMeetingIntent } from "@/lib/redde/scoring";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge ?? "", { status: 200 });
  }

  return NextResponse.json({ error: "Invalid verification token." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const payload = await request.json();
  const incomingMessages = extractWhatsAppTextMessages(payload);
  const results = [];

  for (const incoming of incomingMessages) {
    const { lead, conversation, parsed } = await createOrUpdateLeadFromMessage(incoming.text, incoming.from);
    const savedIncoming = await saveMessage({
      leadId: lead.id,
      conversationId: conversation.id,
      senderType: "lead",
      content: incoming.text,
      whatsappMessageId: incoming.id,
      rawPayload: incoming.raw,
    });

    if (savedIncoming.duplicate) {
      results.push({ lead_id: lead.id, duplicate: true });
      continue;
    }

    if (lead.ai_paused || autoReplyBlockedStatuses.includes(lead.status)) {
      results.push({ lead_id: lead.id, skipped: lead.ai_paused ? "ai_paused" : "status_blocked" });
      continue;
    }

    const meetingSuggestion = extractMeetingSuggestion(incoming.text);
    if (meetingSuggestion) {
      const supabase = requireSupabase();
      const { data: existingMeetings } = await supabase
        .from("meeting_requests")
        .select("requested_date, requested_start_time, requested_end_time, status")
        .in("status", ["pending_human_confirmation", "confirmed"]);
      const availability = await checkMeetingAvailability(
        meetingSuggestion.date,
        meetingSuggestion.startTime,
        existingMeetings ?? [],
      );
      const reply = availability.available
        ? preReservedMeetingMessage(meetingSuggestion.date, meetingSuggestion.startTime)
        : `Esse horário já está reservado. Tenho disponibilidade em outro horário próximo.\n\nPode ser às ${availability.alternatives?.[0]?.startTime ?? "09:00"} ou ${availability.alternatives?.[1]?.startTime ?? "10:00"}?`;

      if (availability.available) {
        await supabase.from("meeting_requests").insert({
          lead_id: lead.id,
          requested_date: meetingSuggestion.date,
          requested_start_time: meetingSuggestion.startTime,
          requested_end_time: meetingSuggestion.endTime,
          status: "pending_human_confirmation",
        });
      }

      await updateLeadStatus(lead.id, availability.available ? "meeting_pending_human_confirmation" : "meeting_requested");
      await saveMessage({ leadId: lead.id, conversationId: conversation.id, senderType: "ai", content: reply });
      await sendWhatsAppMessage(incoming.from, reply);
      await sendWhatsAppMessage(
        MAIN_HUMAN_PHONE,
        buildHumanAlert({
          lead: parsed,
          status: availability.available ? "meeting_pending_human_confirmation" : "meeting_requested",
          summary: "Lead informou data e horário para conversa.",
          nextAction: availability.available
            ? "Confirmar visualmente a reunião no painel."
            : "Sugerir novo horário disponível.",
        }),
      );
      results.push({ lead_id: lead.id, meeting: meetingSuggestion, available: availability.available });
      continue;
    }

    if (hasMeetingIntent(incoming.text) || hasVagueMeetingTime(incoming.text)) {
      await updateLeadStatus(lead.id, "meeting_requested");
      await saveMessage({
        leadId: lead.id,
        conversationId: conversation.id,
        senderType: "ai",
        content: meetingTimeFormatFallbackMessage,
      });
      await sendWhatsAppMessage(incoming.from, meetingTimeFormatFallbackMessage);
      results.push({ lead_id: lead.id, reply: meetingTimeFormatFallbackMessage, needs_exact_meeting_time: true });
      continue;
    }

    const ai = await generateAiReply({
      lead: parsed,
      latestMessage: incoming.text,
      history: [],
      isFirstFormMessage: lead.status === "new",
    });

    await updateLeadStatus(lead.id, ai.status, {
      last_ai_message_at: new Date().toISOString(),
      next_followup_at: followUpEligibleStatuses.includes(ai.status) ? lead.next_followup_at : null,
    });

    await saveMessage({
      leadId: lead.id,
      conversationId: conversation.id,
      senderType: "ai",
      content: ai.reply,
    });

    const whatsappResult = await sendWhatsAppMessage(incoming.from, ai.reply);

    if (ai.handoff_required) {
      const alert = buildHumanAlert({
        lead: parsed,
        status: ai.status,
        summary: ai.summary,
        nextAction: ai.next_action,
      });
      await sendWhatsAppMessage(MAIN_HUMAN_PHONE, alert);
    }

    results.push({ lead_id: lead.id, reply: ai.reply, whatsapp: whatsappResult });
  }

  return NextResponse.json({ ok: true, results });
}
