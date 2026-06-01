import { google } from "googleapis";
import { DEFAULT_MEETING_DURATION_MINUTES, DEFAULT_TIMEZONE } from "../redde/constants";
import type { LeadFormFields } from "../redde/types";

function getCalendarClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken || !process.env.GOOGLE_CALENDAR_ID) {
    return null;
  }

  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });
  return google.calendar({ version: "v3", auth });
}

export async function listCalendarBusySlots(date: string, startTime: string, endTime: string) {
  const calendar = getCalendarClient();
  if (!calendar) return [];

  const timeMin = toSaoPauloDateTime(date, startTime);
  const timeMax = toSaoPauloDateTime(date, endTime);
  const response = await calendar.freebusy.query({
    requestBody: {
      timeMin,
      timeMax,
      timeZone: DEFAULT_TIMEZONE,
      items: [{ id: process.env.GOOGLE_CALENDAR_ID }],
    },
  });

  return response.data.calendars?.[process.env.GOOGLE_CALENDAR_ID ?? ""]?.busy ?? [];
}

export async function createCalendarEvent(input: {
  lead: LeadFormFields;
  date: string;
  startTime: string;
  summary?: string;
  leadUrl?: string;
}) {
  const calendar = getCalendarClient();
  if (!calendar) {
    return { ok: false, skipped: true, error: "Google Calendar credentials are not configured." };
  }

  const start = toSaoPauloDateTime(input.date, input.startTime);
  const endDate = new Date(`${input.date}T${input.startTime}:00`);
  endDate.setMinutes(endDate.getMinutes() + DEFAULT_MEETING_DURATION_MINUTES);
  const end = toSaoPauloDateTime(input.date, `${String(endDate.getHours()).padStart(2, "0")}:${String(endDate.getMinutes()).padStart(2, "0")}`);
  const attendees = input.lead.email ? [{ email: input.lead.email }] : [];

  const event = await calendar.events.insert({
    calendarId: process.env.GOOGLE_CALENDAR_ID,
    requestBody: {
      summary: `Diagnóstico Redde People - ${input.lead.full_name ?? "Lead"}`,
      description: [
        `Nome do lead: ${input.lead.full_name ?? "-"}`,
        `Telefone: ${input.lead.phone_number ?? "-"}`,
        `E-mail: ${input.lead.email ?? "-"}`,
        `Papel na contratação: ${input.lead.role_type ?? "-"}`,
        `Tamanho da empresa: ${input.lead.company_size ?? "-"}`,
        `Problema principal: ${input.lead.main_problem ?? "-"}`,
        `Urgência: ${input.lead.urgency ?? "-"}`,
        `Resumo da conversa: ${input.summary ?? "-"}`,
        `Link para o lead no painel: ${input.leadUrl ?? "-"}`,
      ].join("\n"),
      start: { dateTime: start, timeZone: DEFAULT_TIMEZONE },
      end: { dateTime: end, timeZone: DEFAULT_TIMEZONE },
      attendees,
    },
  });

  return { ok: true, skipped: false, eventId: event.data.id };
}

export function toSaoPauloDateTime(date: string, time: string) {
  return `${date}T${time.slice(0, 5)}:00-03:00`;
}
