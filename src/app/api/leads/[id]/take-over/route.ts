import { NextResponse } from "next/server";
import { requireRole } from "@/lib/redde/auth";
import { requireSupabase } from "@/lib/redde/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "sdr"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const supabase = requireSupabase();
  const now = new Date().toISOString();

  const [{ error: leadError }, { error: conversationError }] = await Promise.all([
    supabase
      .from("leads")
      .update({
        status: "human_took_over",
        ai_paused: true,
        ai_pause_reason: "Humano assumiu atendimento",
        ai_paused_by: auth.userId,
        ai_paused_at: now,
        assigned_to: auth.userId,
        updated_at: now,
      })
      .eq("id", id),
    supabase
      .from("conversations")
      .update({
        human_takeover: true,
        ai_enabled: false,
        updated_at: now,
      })
      .eq("lead_id", id),
  ]);

  if (leadError || conversationError) {
    return NextResponse.json({ error: leadError?.message ?? conversationError?.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

