import { NextResponse } from "next/server";
import { checkMeetingAvailability } from "@/lib/redde/availability";
import { generateAiReply } from "@/lib/redde/ai";
import { preReservedMeetingMessage } from "@/lib/redde/constants";
import { getLeadContext, requireSupabase, saveMessage, updateLeadStatus } from "@/lib/redde/repository";
import { extractMeetingSuggestion } from "@/lib/redde/scheduling";

export async function POST(request: Request) {
  const body = await request.json();
  const { lead_id, conversation_id, message } = body;

  if (!lead_id || !conversation_id || !message) {
    return NextResponse.json({ error: "lead_id, conversation_id and message are required." }, { status: 400 });
  }

  const { lead, messages } = await getLeadContext(lead_id);

  await saveMessage({
    leadId: lead_id,
    conversationId: conversation_id,
    senderType: "lead",
    content: message,
  });

  if (lead.ai_paused) {
    return NextResponse.json({
      reply: null,
      status: "paused",
      handoff_required: false,
    });
  }

  const meetingSuggestion = extractMeetingSuggestion(message);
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
        lead_id,
        requested_date: meetingSuggestion.date,
        requested_start_time: meetingSuggestion.startTime,
        requested_end_time: meetingSuggestion.endTime,
        status: "pending_human_confirmation",
      });
    }

    const status = availability.available ? "meeting_pending_human_confirmation" : "meeting_requested";
    await saveMessage({ leadId: lead_id, conversationId: conversation_id, senderType: "ai", content: reply });
    await updateLeadStatus(lead_id, status);

    return NextResponse.json({
      reply,
      status,
      handoff_required: true,
      availability,
    });
  }

  const ai = await generateAiReply({ lead, latestMessage: message, history: messages });

  await saveMessage({
    leadId: lead_id,
    conversationId: conversation_id,
    senderType: "ai",
    content: ai.reply,
  });
  await updateLeadStatus(lead_id, ai.status, {
    last_ai_message_at: new Date().toISOString(),
  });

  return NextResponse.json({
    reply: ai.reply,
    status: ai.status,
    handoff_required: ai.handoff_required,
  });
}
