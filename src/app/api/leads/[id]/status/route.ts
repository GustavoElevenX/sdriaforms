import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/redde/auth";
import { updateLeadStatus } from "@/lib/redde/repository";
import type { LeadStatus } from "@/lib/redde/types";

const leadStatuses = [
  "new",
  "ai_active",
  "waiting_lead_reply",
  "qualified",
  "meeting_requested",
  "meeting_pending_human_confirmation",
  "meeting_confirmed",
  "human_intervention_required",
  "human_took_over",
  "paused",
  "closed_won",
  "closed_lost",
  "not_responded",
  "invalid_candidate",
] as const satisfies readonly LeadStatus[];

const schema = z.object({
  status: z.enum(leadStatuses),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "sdr"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json({ error: "Status inválido." }, { status: 400 });
  }

  await updateLeadStatus(id, parsed.data.status);
  return NextResponse.json({ ok: true });
}
