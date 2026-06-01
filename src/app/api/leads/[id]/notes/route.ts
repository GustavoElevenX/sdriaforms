import { NextResponse } from "next/server";
import { requireSupabase } from "@/lib/redde/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { note, user_id } = await request.json();

  if (!note) return NextResponse.json({ error: "note is required." }, { status: 400 });

  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from("lead_notes")
    .insert({ lead_id: id, user_id: user_id ?? null, note })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

