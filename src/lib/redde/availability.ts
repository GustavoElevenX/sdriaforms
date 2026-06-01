import { addMinutes, format, isAfter, isBefore, isEqual, parseISO } from "date-fns";
import { DEFAULT_MEETING_DURATION_MINUTES } from "./constants";
import type { AvailabilityResult, MeetingRequest } from "./types";
import { listCalendarBusySlots } from "../integrations/google-calendar";

const START = "09:00";
const END = "17:00";

function minutes(time: string) {
  const [hours, mins] = time.split(":").map(Number);
  return hours * 60 + mins;
}

function endTime(startTime: string) {
  const [hours, mins] = startTime.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, mins);
  return format(addMinutes(date, DEFAULT_MEETING_DURATION_MINUTES), "HH:mm");
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return minutes(aStart) < minutes(bEnd) && minutes(bStart) < minutes(aEnd);
}

export async function checkMeetingAvailability(
  date: string,
  startTime: string,
  existingMeetings: Pick<
    MeetingRequest,
    "requested_date" | "requested_start_time" | "requested_end_time" | "status"
  >[] = [],
): Promise<AvailabilityResult> {
  const start = startTime.slice(0, 5);
  const end = endTime(start);
  const day = parseISO(`${date}T00:00:00`);
  const dayOfWeek = day.getDay();

  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return { available: false, reason: "Não agendar sábado ou domingo.", alternatives: alternatives(date, start) };
  }

  if (minutes(start) < minutes(START) || minutes(end) > minutes(END)) {
    return {
      available: false,
      reason: "Horário fora da janela de segunda a sexta, 09:00 às 17:00.",
      alternatives: alternatives(date, start),
    };
  }

  const blockingMeeting = existingMeetings.find((meeting) => {
    if (!["pending_human_confirmation", "confirmed"].includes(meeting.status)) return false;
    if (meeting.requested_date !== date) return false;
    return overlaps(
      start,
      end,
      meeting.requested_start_time.slice(0, 5),
      meeting.requested_end_time.slice(0, 5),
    );
  });

  if (blockingMeeting) {
    return { available: false, reason: "Horário já ocupado por reunião local.", alternatives: alternatives(date, start) };
  }

  const calendarBusy = await listCalendarBusySlots(date, start, end).catch(() => []);
  if (calendarBusy.length > 0) {
    return {
      available: false,
      reason: "Horário já ocupado no Google Calendar.",
      alternatives: alternatives(date, start),
    };
  }

  return { available: true };
}

function alternatives(date: string, startTime: string) {
  const requested = parseISO(`${date}T${startTime}:00`);
  const options: Array<{ date: string; startTime: string; endTime: string }> = [];

  for (const offset of [30, 60, 90, 120, 24 * 60]) {
    const candidate = addMinutes(requested, offset);
    const day = candidate.getDay();
    const start = format(candidate, "HH:mm");
    const end = endTime(start);
    const insideWindow =
      (isAfter(candidate, parseISO(`${format(candidate, "yyyy-MM-dd")}T${START}:00`)) ||
        isEqual(candidate, parseISO(`${format(candidate, "yyyy-MM-dd")}T${START}:00`))) &&
      isBefore(parseISO(`${format(candidate, "yyyy-MM-dd")}T${end}:00`), parseISO(`${format(candidate, "yyyy-MM-dd")}T17:01:00`));

    if (day !== 0 && day !== 6 && insideWindow) {
      options.push({ date: format(candidate, "yyyy-MM-dd"), startTime: start, endTime: end });
    }

    if (options.length === 2) break;
  }

  return options;
}
