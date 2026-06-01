import type { LeadFormFields, ScoreLabel } from "./types";

function includesAny(input: string | undefined, words: string[]) {
  const text = input
    ?.normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
  return Boolean(text && words.some((word) => text.includes(word)));
}

export function scoreLabel(score: number): ScoreLabel {
  if (score >= 90) return "reuniao_prioritaria";
  if (score >= 60) return "quente";
  if (score >= 30) return "morno";
  return "frio";
}

export function scoreLead(
  lead: LeadFormFields,
  signals: { acceptedMeeting?: boolean; informedDateTime?: boolean; candidateIntent?: boolean } = {},
) {
  let score = 0;

  if (includesAny(lead.role_type, ["dono", "socio"])) score += 25;
  if (includesAny(lead.role_type, ["diretor", "gestor"])) score += 20;
  if (includesAny(lead.role_type, ["rh interno", "recursos humanos"])) score += 15;
  if (includesAny(lead.role_type, ["responsavel por contratacao"])) score += 15;
  if (includesAny(lead.decision_involvement, ["sou decisor"])) score += 25;
  if (includesAny(lead.decision_involvement, ["influencio"])) score += 15;
  if (includesAny(lead.company_size, ["16 a 50"])) score += 20;
  if (includesAny(lead.company_size, ["51", "mais"])) score += 25;
  if (includesAny(lead.company_size, ["6 a 15"])) score += 15;
  if (includesAny(lead.urgency, ["resolver agora"])) score += 25;
  if (includesAny(lead.urgency, ["proximos 30 dias", "próximos 30 dias"])) score += 15;
  if (
    includesAny(lead.main_problem, [
      "contratamos errado",
      "rotatividade",
      "vaga aberta",
      "produzindo menos",
      "cultura",
      "onboarding",
      "performance",
    ])
  ) {
    score += 20;
  }
  if (signals.acceptedMeeting) score += 30;
  if (signals.informedDateTime) score += 40;
  if (signals.candidateIntent || hasCandidateIntent(lead.raw_message)) score -= 100;
  if (includesAny(lead.decision_involvement, ["nao participo", "não participo"])) score -= 40;
  if (includesAny(lead.company_size, ["nao tenho equipe", "não tenho equipe", "ainda nao tenho equipe"])) score -= 50;

  return { score, score_label: scoreLabel(score) };
}

export function hasCandidateIntent(text: string) {
  return includesAny(text, [
    "curriculo",
    "currículo",
    "procurando emprego",
    "vaga de emprego",
    "trabalhar",
    "oportunidade de trabalho",
    "sou candidato",
  ]);
}

export function hasPricingIntent(text: string) {
  return includesAny(text, ["preco", "preço", "valor", "quanto custa", "orcamento", "orçamento"]);
}

export function hasHumanRequest(text: string) {
  return includesAny(text, ["atendente", "humano", "pessoa", "consultor", "falar com alguem", "falar com alguém"]);
}

export function hasMeetingIntent(text: string) {
  return includesAny(text, ["reuniao", "reunião", "marcar", "agendar", "conversa", "horario", "horário"]);
}
