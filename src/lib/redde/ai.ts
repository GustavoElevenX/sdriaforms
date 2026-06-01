import OpenAI from "openai";
import { aiMainPrompt, candidateMessage, unknownAnswerMessage } from "./constants";
import { buildFirstReply } from "./messages";
import { hasCandidateIntent, hasHumanRequest, hasMeetingIntent, hasPricingIntent, scoreLead } from "./scoring";
import type { AiProcessResult, ConversationMessage, LeadFormFields, LeadStatus } from "./types";

function compactLeadContext(lead: LeadFormFields) {
  return JSON.stringify(
    {
      nome: lead.full_name,
      telefone: lead.phone_number,
      email: lead.email,
      perfil: lead.role_type,
      decisao: lead.decision_involvement,
      colaboradores: lead.company_size,
      problema: lead.main_problem,
      urgencia: lead.urgency,
    },
    null,
    2,
  );
}

function compactHistory(messages: Pick<ConversationMessage, "sender_type" | "content">[] = []) {
  return messages
    .slice(-12)
    .map((message) => `${message.sender_type}: ${message.content}`)
    .join("\n");
}

export async function generateAiReply(input: {
  lead: LeadFormFields;
  latestMessage: string;
  history?: Pick<ConversationMessage, "sender_type" | "content">[];
  isFirstFormMessage?: boolean;
}): Promise<AiProcessResult> {
  const candidate = hasCandidateIntent(input.latestMessage) || hasCandidateIntent(input.lead.raw_message);
  if (candidate) {
    return {
      reply: candidateMessage,
      status: "invalid_candidate",
      handoff_required: true,
      summary: "Lead demonstrou intenção de candidato ou envio de currículo.",
      next_action: "Encerrar fluxo comercial e, se necessário, orientar por canal apropriado.",
    };
  }

  const handoffByMessage =
    hasPricingIntent(input.latestMessage) || hasHumanRequest(input.latestMessage) || hasMeetingIntent(input.latestMessage);
  const scored = scoreLead(input.lead, { acceptedMeeting: hasMeetingIntent(input.latestMessage) });
  const strongLead = scored.score >= 80;

  if (input.isFirstFormMessage) {
    return {
      reply: buildFirstReply(input.lead),
      status: strongLead ? "qualified" : "ai_active",
      handoff_required: strongLead,
      summary: "Lead recebido pelo formulário instantâneo e qualificado inicialmente pelos dados enviados.",
      next_action: "Acompanhar resposta da primeira pergunta de qualificação.",
    };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      reply: fallbackReply(input.latestMessage, handoffByMessage),
      status: handoffByMessage ? "human_intervention_required" : "waiting_lead_reply",
      handoff_required: handoffByMessage,
      summary: "Resposta gerada por fallback local porque OPENAI_API_KEY não está configurada.",
      next_action: handoffByMessage ? "SDR deve assumir ou confirmar próximos passos." : "Aguardar resposta do lead.",
    };
  }

  const client = new OpenAI({ apiKey });
  const prompt = aiMainPrompt
    .replace("{{lead_context}}", compactLeadContext(input.lead))
    .replace("{{conversation_history}}", compactHistory(input.history))
    .replace("{{latest_message}}", input.latestMessage);

  try {
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
      messages: [{ role: "system", content: prompt }],
      temperature: 0.4,
    });

    return {
      reply: completion.choices[0]?.message.content?.trim() || unknownAnswerMessage,
      status: (handoffByMessage ? "human_intervention_required" : "waiting_lead_reply") as LeadStatus,
      handoff_required: handoffByMessage || strongLead,
      summary: "Resposta gerada com contexto do formulário e histórico recente.",
      next_action: handoffByMessage ? "SDR deve revisar e continuar o atendimento." : "Aguardar resposta do lead.",
    };
  } catch {
    return {
      reply: unknownAnswerMessage,
      status: "human_intervention_required",
      handoff_required: true,
      summary: "A geração da IA falhou e o atendimento foi direcionado para humano.",
      next_action: "SDR deve revisar o histórico e responder manualmente.",
    };
  }
}

function fallbackReply(latestMessage: string, handoff: boolean) {
  if (handoff) {
    return "Entendi. Vou direcionar esse ponto para a equipe da Redde People acompanhar com mais cuidado por aqui.";
  }

  if (hasMeetingIntent(latestMessage)) {
    return "Faz sentido conversarmos por 30 minutos para entender melhor esse cenário. Qual dia e horário entre 9h e 17h fica melhor para você?";
  }

  return "Entendi. Para te direcionar melhor: essa dificuldade hoje está mais ligada à contratação, à adaptação das pessoas depois que entram ou à performance do time?";
}

