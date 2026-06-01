import { NextResponse } from "next/server";
import { sendWhatsAppMessage } from "@/lib/integrations/whatsapp";
import { requireRole } from "@/lib/redde/auth";
import { getLeadContext, requireSupabase, saveMessage } from "@/lib/redde/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "sdr"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const { send_contextual_message, message } = await request.json().catch(() => ({}));
  const supabase = requireSupabase();

  const { data: lead, error } = await supabase
    .from("leads")
    .update({
      ai_paused: false,
      ai_resumed_by: auth.userId,
      ai_resumed_at: new Date().toISOString(),
      status: "ai_active",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (send_contextual_message) {
    const { messages } = await getLeadContext(id);
    const conversationId = messages[0]?.conversation_id;
    const contextualMessage =
      message ??
      "Retomando por aqui. Para te direcionar melhor, me conta: esse ponto ainda está sendo prioridade para a empresa?";

    await saveMessage({
      leadId: id,
      conversationId,
      senderType: "ai",
      content: contextualMessage,
    });
    await sendWhatsAppMessage(lead.phone_number, contextualMessage);
  }

  return NextResponse.json({ ok: true });
}
