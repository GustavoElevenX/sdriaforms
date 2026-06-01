import { addDays, format } from "date-fns";
import { DEFAULT_MEETING_DURATION_MINUTES } from "./constants";

function pad(value: string | number) {
  return String(value).padStart(2, "0");
}

export function endTimeFromStart(startTime: string) {
  const [hours, minutes] = startTime.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes);
  date.setMinutes(date.getMinutes() + DEFAULT_MEETING_DURATION_MINUTES);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function extractMeetingSuggestion(text: string, now = new Date()) {
  const normalized = text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
  const timeMatch = normalized.match(/\b([01]?\d|2[0-3])(?::([0-5]\d)|\s*h)\b/);
  if (!timeMatch) return null;

  const startTime = `${pad(timeMatch[1])}:${pad(timeMatch[2] ?? "00")}`;
  let date: string | null = null;

  const isoDate = normalized.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoDate) date = `${isoDate[1]}-${isoDate[2]}-${isoDate[3]}`;

  const brDate = normalized.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (!date && brDate) {
    const year = brDate[3]
      ? Number(brDate[3].length === 2 ? `20${brDate[3]}` : brDate[3])
      : now.getFullYear();
    date = `${year}-${pad(brDate[2])}-${pad(brDate[1])}`;
  }

  if (!date && normalized.includes("amanha")) {
    date = format(addDays(now, 1), "yyyy-MM-dd");
  }

  if (!date && normalized.includes("hoje")) {
    date = format(now, "yyyy-MM-dd");
  }

  if (!date) return null;

  return {
    date,
    startTime,
    endTime: endTimeFromStart(startTime),
  };
}

export function hasVagueMeetingTime(text: string) {
  const normalized = text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

  return [
    "manha",
    "de manha",
    "tarde",
    "a tarde",
    "depois do almoco",
    "segunda",
    "terca",
    "quarta",
    "quinta",
    "sexta",
    "qualquer horario",
    "qualquer hora",
    "proxima",
    "proximo",
  ].some((term) => normalized.includes(term));
}
