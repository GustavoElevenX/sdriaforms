import { NextResponse } from "next/server";
import { sendWhatsAppMessage } from "@/lib/integrations/whatsapp";

export async function POST(request: Request) {
  const { to, message } = await request.json();

  if (!to || !message) {
    return NextResponse.json({ error: "to and message are required." }, { status: 400 });
  }

  const result = await sendWhatsAppMessage(to, message);
  return NextResponse.json(result, { status: result.ok || result.skipped ? 200 : 502 });
}

