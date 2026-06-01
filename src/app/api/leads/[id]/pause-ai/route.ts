import { NextResponse } from "next/server";
import { requireRole } from "@/lib/redde/auth";
import { requireSupabase } from "@/lib/redde/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "sdr"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const { reason } = await request.json().catch(() => ({}));
  const supabase = requireSupabase();

  const { error } = await supabase
    .from("leads")
    .update({
      ai_paused: true,
      ai_pause_reason: reason ?? "SDR pausou a IA",
      ai_paused_by: auth.userId,
      ai_paused_at: new Date().toISOString(),
      status: "paused",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
