import type { LeadFormFields, LeadStatus } from "./types";

export function buildFirstReply(lead: LeadFormFields) {
  const firstName = lead.full_name?.split(" ")[0];
  const greeting = firstName ? `Olá, ${firstName}.` : "Olá, tudo certo?";
  const problem = lead.main_problem?.toLowerCase() ?? "";

  if (problem.includes("vaga aberta")) {
    return `${greeting} Recebemos seu diagnóstico aqui da Redde People.\n\nVi que ${lead.decision_involvement ? "você participa da decisão" : "você trouxe um contexto de contratação"}${lead.company_size ? `, tem uma empresa com ${lead.company_size} colaboradores` : ""} e hoje o maior problema é uma vaga aberta sem encontrar pessoas com o perfil certo.\n\nEssa vaga está travando a operação hoje ou é uma contratação para crescimento?`;
  }

  if (problem.includes("produzindo menos") || problem.includes("produtividade")) {
    return `${greeting} Recebemos seu diagnóstico aqui da Redde People.\n\nVi que o principal ponto hoje é a equipe produzir menos do que deveria.\n\nPara entender melhor: você sente que o problema está mais na contratação das pessoas, na gestão do time ou na falta de clareza sobre o que cada um precisa entregar?`;
  }

  return `${greeting} Recebemos seu diagnóstico aqui da Redde People.\n\nVi que ${lead.decision_involvement ? "você participa da decisão" : "você trouxe um contexto importante"}${lead.company_size ? `, tem uma empresa com ${lead.company_size} colaboradores` : ""}${lead.main_problem ? ` e hoje o que mais pesa é ${lead.main_problem.toLowerCase()}` : ""}.\n\nAntes de te direcionar para uma conversa, preciso entender melhor uma coisa: esse problema tem afetado mais a operação, o atendimento ao cliente ou a produtividade do time?`;
}

export function buildHumanAlert(input: {
  lead: LeadFormFields;
  status: LeadStatus;
  summary: string;
  nextAction: string;
}) {
  return `🚨 Lead precisa de intervenção humana

Nome: ${input.lead.full_name ?? "-"}
Telefone: ${input.lead.phone_number ?? "-"}
E-mail: ${input.lead.email ?? "-"}
Perfil: ${input.lead.role_type ?? "-"}
Decisão: ${input.lead.decision_involvement ?? "-"}
Colaboradores: ${input.lead.company_size ?? "-"}
Problema: ${input.lead.main_problem ?? "-"}
Urgência: ${input.lead.urgency ?? "-"}
Status: ${input.status}

Resumo:
${input.summary}

Próxima ação sugerida:
${input.nextAction}`;
}

export function buildFollowUp(lead: LeadFormFields, followupCount: number) {
  const name = lead.full_name?.split(" ")[0] ?? "Olá";

  if (followupCount === 0) {
    return `${name}, só para entender melhor e não te direcionar errado: ${lead.main_problem ? "esse problema está" : "essa situação está"} pesando mais em custo, retrabalho ou queda de produtividade?`;
  }

  if (followupCount === 1) {
    return `${name}, pelo que você respondeu no diagnóstico, parece que existe uma dor real com contratação.\n\nFaz sentido marcarmos uma conversa rápida de 30 minutos para entender onde o processo pode estar falhando?`;
  }

  if (followupCount === 2) {
    return `${name}, passando só para fechar esse ponto.\n\nA Redde People consegue analisar se o problema está na seleção, no perfil da vaga, na cultura ou na gestão depois da contratação.\n\nVocê teria algum horário entre 9h e 17h nesta semana para uma conversa de 30 minutos?`;
  }

  return `${name}, vou deixar seu atendimento em aberto por aqui.\n\nSe ainda fizer sentido entender como reduzir contratações erradas e estruturar melhor o processo de seleção, é só me chamar por aqui que retomamos.`;
}
