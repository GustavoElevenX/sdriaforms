import { describe, expect, it } from "vitest";
import { checkMeetingAvailability } from "../src/lib/redde/availability";
import { parseLeadFormMessage } from "../src/lib/redde/parser";
import { extractMeetingSuggestion } from "../src/lib/redde/scheduling";
import { hasCandidateIntent, scoreLead } from "../src/lib/redde/scoring";
import { toSaoPauloDateTime } from "../src/lib/integrations/google-calendar";

describe("parseLeadFormMessage", () => {
  it("maps Meta form variations to structured fields", () => {
    const parsed = parseLeadFormMessage(`Olá!

Full name: Rafael Andrade
Phone number: +5535991315122
Email: rafael.gisele@icloud.com
Você está preenchendo este formulário como:: Dono / Sócio da empresa
Você participa da decisão de contratação da empresa?: Sim, sou decisor
Quantos colaboradores sua empresa tem hoje?: 16 a 50
Qual problema mais pesa hoje na sua empresa?: Contratamos errado com frequência
Qual sua urgência para resolver isso?: Preciso resolver agora`);

    expect(parsed.full_name).toBe("Rafael Andrade");
    expect(parsed.phone_number).toBe("+5535991315122");
    expect(parsed.email).toBe("rafael.gisele@icloud.com");
    expect(parsed.role_type).toBe("Dono / Sócio da empresa");
    expect(parsed.decision_involvement).toBe("Sim, sou decisor");
    expect(parsed.company_size).toBe("16 a 50");
    expect(parsed.main_problem).toBe("Contratamos errado com frequência");
    expect(parsed.urgency).toBe("Preciso resolver agora");
  });

  it("does not treat phone_number_verified as phone", () => {
    const parsed = parseLeadFormMessage(`phone_number_verified: false
Phone number: +5598999990000`);

    expect(parsed.phone_number).toBe("+5598999990000");
  });
});

describe("scoreLead", () => {
  it("scores a decisive urgent company lead as priority", () => {
    const result = scoreLead({
      raw_message: "",
      role_type: "Dono / Sócio da empresa",
      decision_involvement: "Sim, sou decisor",
      company_size: "16 a 50",
      main_problem: "Contratamos errado com frequência",
      urgency: "Preciso resolver agora",
    });

    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.score_label).toBe("reuniao_prioritaria");
  });

  it("penalizes candidates", () => {
    expect(hasCandidateIntent("Quero enviar meu currículo")).toBe(true);
  });
});

describe("checkMeetingAvailability", () => {
  it("rejects weekends and occupied slots", async () => {
    const saturday = await checkMeetingAvailability("2026-06-06", "10:00", []);
    expect(saturday.available).toBe(false);

    const occupied = await checkMeetingAvailability("2026-06-02", "10:00", [
      {
        requested_date: "2026-06-02",
        requested_start_time: "10:00",
        requested_end_time: "10:30",
        status: "pending_human_confirmation",
      },
    ]);
    expect(occupied.available).toBe(false);
  });

  it("accepts a free business-hour slot", async () => {
    const result = await checkMeetingAvailability("2026-06-02", "09:30", []);
    expect(result.available).toBe(true);
  });
});

describe("extractMeetingSuggestion", () => {
  it("extracts tomorrow at 10h", () => {
    const result = extractMeetingSuggestion("Pode ser amanhã às 10h?", new Date("2026-06-01T12:00:00"));
    expect(result).toEqual({ date: "2026-06-02", startTime: "10:00", endTime: "10:30" });
  });
});

describe("Google Calendar timezone", () => {
  it("keeps the requested Brasília hour with explicit offset", () => {
    expect(toSaoPauloDateTime("2026-06-02", "10:00")).toBe("2026-06-02T10:00:00-03:00");
  });
});
