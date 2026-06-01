import { NextResponse } from "next/server";
import { sendWhatsAppMessage } from "@/lib/integrations/whatsapp";
import { requireRole } from "@/lib/redde/auth";
import { rejectedMeetingMessage } from "@/lib/redde/constants";
import { requireSupabase, saveMessage } from "@/lib/redde/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "sdr"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const { reason, suggested_time, notify_lead = true } = await request.json();
  const supabase = requireSupabase();

  const { data: meeting, error: meetingError } = await supabase
    .from("meeting_requests")
    .select("*, leads(*)")
    .eq("id", id)
    .single();

  if (meetingError) return NextResponse.json({ error: meetingError.message }, { status: 404 });

  const { error } = await supabase
    .from("meeting_requests")
    .update({
      status: "rejected",
      rejected_by: auth.userId,
      rejected_at: new Date().toISOString(),
      rejection_reason: reason ?? "Horário indisponível",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (notify_lead) {
    const message = rejectedMeetingMessage(suggested_time);
    const { data: conversation } = await supabase
      .from("conversations")
      .select("id")
      .eq("lead_id", meeting.lead_id)
      .maybeSingle();
    await saveMessage({
      leadId: meeting.lead_id,
      conversationId: conversation?.id,
      senderType: "ai",
      content: message,
    });
    await sendWhatsAppMessage(meeting.leads.phone_number, message);
  }

  return NextResponse.json({ ok: true });
}
