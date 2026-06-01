const WHATSAPP_API_VERSION = "v20.0";

export async function sendWhatsAppMessage(to: string, message: string) {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken || !phoneNumberId) {
    return {
      ok: false,
      skipped: true,
      error: "WhatsApp credentials are not configured.",
    };
  }

  const response = await fetch(
    `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: {
          preview_url: false,
          body: message,
        },
      }),
    },
  );

  const data = await response.json().catch(() => null);

  return {
    ok: response.ok,
    skipped: false,
    data,
    error: response.ok ? undefined : JSON.stringify(data),
  };
}

export function extractWhatsAppTextMessages(payload: unknown) {
  const entries = (payload as { entry?: unknown[] })?.entry ?? [];
  const messages: Array<{
    from: string;
    id?: string;
    text: string;
    timestamp?: string;
    raw: unknown;
  }> = [];

  for (const entry of entries) {
    const changes = (entry as { changes?: unknown[] })?.changes ?? [];
    for (const change of changes) {
      const value = (change as { value?: { messages?: unknown[] } })?.value;
      for (const message of value?.messages ?? []) {
        const typed = message as {
          from?: string;
          id?: string;
          timestamp?: string;
          text?: { body?: string };
          type?: string;
        };

        if (typed.type === "text" && typed.from && typed.text?.body) {
          messages.push({
            from: typed.from,
            id: typed.id,
            text: typed.text.body,
            timestamp: typed.timestamp,
            raw: message,
          });
        }
      }
    }
  }

  return messages;
}

