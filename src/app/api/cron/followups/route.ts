import { addHours } from "date-fns";
import { NextResponse } from "next/server";
import { sendWhatsAppMessage } from "@/lib/integrations/whatsapp";
import { buildFollowUp } from "@/lib/redde/messages";
import { requireSupabase, saveMessage } from "@/lib/redde/repository";

const intervals = [2, 24, 72, 96];

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET não configurado." }, { status: 503 });
  }

  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = requireSupabase();
  const { data: leads, error } = await supabase
    .from("leads")
    .select("*, conversations(id)")
    .lte("next_followup_at", new Date().toISOString())
    .eq("ai_paused", false)
    .in("status", ["ai_active", "waiting_lead_reply", "qualified"])
    .lt("followup_count", 4);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const processed = [];
  for (const lead of leads ?? []) {
    const count = lead.followup_count ?? 0;
    const message = buildFollowUp(lead, count);
    const conversationId = lead.conversations?.[0]?.id;

    await sendWhatsAppMessage(lead.phone_number, message);
    await saveMessage({
      leadId: lead.id,
      conversationId,
      senderType: "ai",
      content: message,
    });

    const nextCount = count + 1;
    const reachedLimit = nextCount >= 4;
    await supabase
      .from("leads")
      .update({
        followup_count: nextCount,
        next_followup_at: reachedLimit ? null : addHours(new Date(), intervals[nextCount]).toISOString(),
        status: reachedLimit ? "not_responded" : "waiting_lead_reply",
        ai_paused: reachedLimit,
        ai_pause_reason: reachedLimit ? "Limite de 4 follow-ups atingido" : lead.ai_pause_reason,
        updated_at: new Date().toISOString(),
      })
      .eq("id", lead.id);

    processed.push({ lead_id: lead.id, followup_count: nextCount, reached_limit: reachedLimit });
  }

  return NextResponse.json({ ok: true, processed });
}
