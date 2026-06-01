import { NextResponse } from "next/server";
import { requireRole } from "@/lib/redde/auth";
import { requireSupabase } from "@/lib/redde/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "sdr"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const { note } = await request.json();

  if (!note) return NextResponse.json({ error: "note is required." }, { status: 400 });

  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from("lead_notes")
    .insert({ lead_id: id, user_id: auth.userId, note })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
