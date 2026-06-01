import { NextResponse } from "next/server";
import { requireSupabase } from "@/lib/redde/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { reason, user_id } = await request.json().catch(() => ({}));
  const supabase = requireSupabase();

  const { error } = await supabase
    .from("leads")
    .update({
      ai_paused: true,
      ai_pause_reason: reason ?? "SDR pausou a IA",
      ai_paused_by: user_id ?? null,
      ai_paused_at: new Date().toISOString(),
      status: "paused",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

