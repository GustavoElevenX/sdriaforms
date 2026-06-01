import { NextResponse } from "next/server";
import { sendWhatsAppMessage } from "@/lib/integrations/whatsapp";
import { requireRole } from "@/lib/redde/auth";
import { saveMessage, updateLeadStatus } from "@/lib/redde/repository";

export async function POST(request: Request) {
  const auth = await requireRole(request, ["admin", "sdr"]);
  if (auth instanceof NextResponse) return auth;

  const { to, message, lead_id, conversation_id } = await request.json();

  if (!to || !message) {
    return NextResponse.json({ error: "to and message are required." }, { status: 400 });
  }

  const result = await sendWhatsAppMessage(to, message);

  if (lead_id) {
    await saveMessage({
      leadId: lead_id,
      conversationId: conversation_id,
      senderType: "human",
      content: message,
    });
    await updateLeadStatus(lead_id, "human_took_over", {
      last_human_message_at: new Date().toISOString(),
    });
  }

  return NextResponse.json(result, { status: result.ok || result.skipped ? 200 : 502 });
}
