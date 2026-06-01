import { NextResponse } from "next/server";
import { requireSupabase } from "@/lib/redde/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { reason, user_id } = await request.json();
  const supabase = requireSupabase();

  const { error } = await supabase
    .from("meeting_requests")
    .update({
      status: "rejected",
      rejected_by: user_id ?? null,
      rejected_at: new Date().toISOString(),
      rejection_reason: reason ?? "Horário indisponível",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

