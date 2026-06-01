import { NextResponse } from "next/server";
import { createCalendarEvent } from "@/lib/integrations/google-calendar";
import { sendWhatsAppMessage } from "@/lib/integrations/whatsapp";
import { confirmedMeetingMessage } from "@/lib/redde/constants";
import { checkMeetingAvailability } from "@/lib/redde/availability";
import { requireSupabase } from "@/lib/redde/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { user_id } = await request.json().catch(() => ({}));
  const supabase = requireSupabase();

  const { data: meeting, error: meetingError } = await supabase
    .from("meeting_requests")
    .select("*, leads(*)")
    .eq("id", id)
    .single();

  if (meetingError) return NextResponse.json({ error: meetingError.message }, { status: 404 });

  const { data: blockingMeetings } = await supabase
    .from("meeting_requests")
    .select("requested_date, requested_start_time, requested_end_time, status")
    .neq("id", id)
    .in("status", ["pending_human_confirmation", "confirmed"]);

  const availability = await checkMeetingAvailability(
    meeting.requested_date,
    meeting.requested_start_time,
    blockingMeetings ?? [],
  );

  if (!availability.available) {
    return NextResponse.json({ error: availability.reason, alternatives: availability.alternatives }, { status: 409 });
  }

  const calendar = await createCalendarEvent({
    lead: meeting.leads,
    date: meeting.requested_date,
    startTime: meeting.requested_start_time.slice(0, 5),
    leadUrl: `${process.env.APP_URL ?? ""}/leads/${meeting.lead_id}`,
  });

  const now = new Date().toISOString();
  await supabase
    .from("meeting_requests")
    .update({
      status: "confirmed",
      google_calendar_event_id: calendar.ok ? calendar.eventId : null,
      confirmed_by: user_id ?? null,
      confirmed_at: now,
      updated_at: now,
    })
    .eq("id", id);

  await supabase.from("leads").update({ status: "meeting_confirmed", updated_at: now }).eq("id", meeting.lead_id);

  const message = confirmedMeetingMessage(meeting.requested_date, meeting.requested_start_time.slice(0, 5));
  await sendWhatsAppMessage(meeting.leads.phone_number, message);

  return NextResponse.json({ ok: true, calendar });
}

