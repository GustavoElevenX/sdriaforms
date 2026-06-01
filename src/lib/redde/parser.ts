import type { LeadFormFields } from "./types";

const keyMap: Array<[RegExp, keyof Omit<LeadFormFields, "raw_message">]> = [
  [/^(full[_\s-]?name|nome completo|nome)$/i, "full_name"],
  [/^(phone[_\s-]?number|phone[_\s-]?number[_\s-]?verified|telefone|celular)$/i, "phone_number"],
  [/^(email|e-mail)$/i, "email"],
  [/^(voce esta preenchendo este formulario como|você está preenchendo este formulário como|perfil|role[_\s-]?type)$/i, "role_type"],
  [/^(voce participa da decisao de contratacao da empresa|você participa da decisão de contratação da empresa|decision[_\s-]?involvement)$/i, "decision_involvement"],
  [/^(quantos colaboradores sua empresa tem hoje|company[_\s-]?size|tamanho da empresa)$/i, "company_size"],
  [/^(qual problema mais pesa hoje na sua empresa|main[_\s-]?problem|problema principal)$/i, "main_problem"],
  [/^(qual sua urgencia para resolver isso|qual sua urgência para resolver isso|urgency|urgencia)$/i, "urgency"],
];

export function normalizeKey(input: string) {
  return input
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[¿?]+$/g, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function cleanValue(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function canonicalKey(rawKey: string) {
  const normalized = normalizeKey(rawKey);
  return keyMap.find(([pattern]) => pattern.test(normalized))?.[1];
}

export function parseLeadFormMessage(rawMessage: string): LeadFormFields {
  const parsed: LeadFormFields = { raw_message: rawMessage };
  const lines = rawMessage.split(/\r?\n/);

  for (const line of lines) {
    const match = line.match(/^\s*(.+?)\s*\?*:+\s*(.+?)\s*$/);
    if (!match) continue;

    const field = canonicalKey(match[1]);
    const value = cleanValue(match[2]);
    if (field && value) parsed[field] = value;
  }

  if (!parsed.email) {
    parsed.email = rawMessage.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
  }

  if (!parsed.phone_number) {
    parsed.phone_number = rawMessage.match(/\+?\d[\d\s().-]{8,}\d/)?.[0]?.replace(/[^\d+]/g, "");
  }

  return parsed;
}

