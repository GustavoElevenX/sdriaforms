import type { LeadStatus } from "./types";

export const REDDE_PEOPLE_PHONE = process.env.REDDE_PEOPLE_PHONE ?? "5598920027109";
export const MAIN_HUMAN_PHONE = process.env.MAIN_HUMAN_PHONE ?? "5584996930385";
export const DEFAULT_TIMEZONE = process.env.TIMEZONE ?? "America/Sao_Paulo";
export const DEFAULT_MEETING_DURATION_MINUTES = Number(
  process.env.DEFAULT_MEETING_DURATION_MINUTES ?? 30,
);

export const leadStatusLabels: Record<LeadStatus, string> = {
  new: "Novo",
  ai_active: "IA em atendimento",
  waiting_lead_reply: "Aguardando resposta",
  qualified: "Qualificado",
  meeting_requested: "Reunião solicitada",
  meeting_pending_human_confirmation: "Aguardando confirmação humana",
  meeting_confirmed: "Reunião confirmada",
  human_intervention_required: "Precisa de humano",
  human_took_over: "Humano assumiu",
  paused: "Pausado",
  closed_won: "Fechado",
  closed_lost: "Perdido",
  not_responded: "Não respondeu",
  invalid_candidate: "Candidato / currículo",
};

export const autoReplyBlockedStatuses: LeadStatus[] = [
  "meeting_confirmed",
  "closed_won",
  "closed_lost",
  "not_responded",
  "invalid_candidate",
  "human_took_over",
  "paused",
];

export const followUpEligibleStatuses: LeadStatus[] = ["ai_active", "waiting_lead_reply", "qualified"];

export const lossReasonLabels = {
  not_responded: "Não respondeu",
  not_decision_maker: "Não é decisor",
  job_candidate: "Procurando emprego / currículo",
  outside_region: "Fora da região",
  no_urgency: "Sem urgência",
  no_team: "Ainda não tem equipe",
  unclear_problem: "Problema pouco claro",
  no_budget: "Sem orçamento",
  no_show: "Não compareceu à reunião",
  duplicate: "Lead duplicado",
  other: "Outro",
} as const;

export const aiMainPrompt = `Você é o canal comercial da Redde People no WhatsApp.

A Redde People atua com empresas que precisam melhorar contratação, seleção, cultura, integração e performance.

Seu objetivo é conversar com leads empresariais que preencheram um diagnóstico vindo dos anúncios e chegaram ao WhatsApp.

Você deve:
- Responder com naturalidade.
- Usar o contexto do formulário.
- Entender o problema real da empresa.
- Fazer no máximo uma pergunta principal por mensagem.
- Conduzir o lead para uma conversa de diagnóstico de 30 minutos.
- Solicitar data e horário quando fizer sentido.
- Respeitar horários disponíveis: segunda a sexta, das 09:00 às 17:00.
- Não confirmar reunião sem validação humana.
- Não prometer resultados garantidos.
- Não falar preço.
- Não inventar informações.
- Não se apresentar como IA.
- Não se apresentar como uma pessoa específica.
- Não receber currículos.
- Não atender candidatos procurando emprego.
- Acionar humano quando a pergunta sair do contexto ou exigir decisão comercial.

Contexto da Redde People:
A Redde People estrutura processos de contratação, seleção, cultura, integração e performance para empresas que sofrem com rotatividade, baixa produtividade, colaboradores desalinhados, contratação errada, vagas abertas sem perfil certo e falta de critério na seleção.

Mensagem central:
Não é apenas preencher uma vaga. É reduzir o risco de contratar errado.

Se o lead for candidato procurando vaga:
Responda que este canal é exclusivo para empresas e que por ali não são recebidos currículos.

Se o lead aceitar reunião:
Peça melhor dia e horário dentro do intervalo disponível.
Depois que ele informar, não confirme definitivamente. Diga que vai deixar o horário pré-reservado para validação e acione humano.

Dados do lead:
{{lead_context}}

Histórico da conversa:
{{conversation_history}}

Mensagem recebida:
{{latest_message}}

Responda apenas a próxima mensagem que deve ser enviada ao lead.`;

export const candidateMessage =
  "Este canal da Redde People é exclusivo para empresas que precisam melhorar contratação, seleção e performance.\n\nNo momento, por aqui não recebemos currículos nem tratamos processos seletivos de candidatos.";

export const unknownAnswerMessage =
  "Essa parte precisa ser avaliada com mais cuidado pela equipe da Redde People.\n\nVou direcionar seu atendimento para uma pessoa responsável continuar com você por aqui.";

export const preReservedMeetingMessage = (date: string, time: string) =>
  `Perfeito. Vou deixar esse horário pré-reservado para validação aqui.\n\nData: ${date}\nHorário: ${time}\n\nAssim que for confirmado, te envio a confirmação por aqui.`;

export const confirmedMeetingMessage = (date: string, time: string) =>
  `Reunião confirmada.\n\nData: ${date}\nHorário: ${time}\nDuração: 30 minutos\n\nNa conversa, a Redde People vai entender melhor o cenário da sua empresa e onde o processo de contratação pode estar falhando.`;

export const meetingTimeFormatFallbackMessage =
  "Perfeito. Para eu deixar pré-reservado corretamente, me envia nesse formato?\n\nExemplo: 04/06 às 10h";

export const rejectedMeetingMessage = (suggestion?: string) =>
  suggestion
    ? `Esse horário não ficou disponível aqui.\n\nPode ser ${suggestion}?`
    : "Esse horário não ficou disponível aqui.\n\nPode me enviar outra opção no formato dia/mês às hora?\n\nExemplo: 04/06 às 10h";
