"use client";

import {
  Bell,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  MessageSquareText,
  PauseCircle,
  PlayCircle,
  Search,
  Send,
  Settings,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { leadStatusLabels } from "@/lib/redde/constants";
import type { LeadStatus } from "@/lib/redde/types";

const demoLeads = [
  {
    id: "lead-1",
    name: "Rafael Andrade",
    phone: "+55 35 99131-5122",
    email: "rafael.gisele@icloud.com",
    role: "Dono / Sócio da empresa",
    decision: "Sim, sou decisor",
    companySize: "16 a 50",
    problem: "Contratamos errado com frequência",
    urgency: "Preciso resolver agora",
    status: "meeting_pending_human_confirmation" as LeadStatus,
    score: 115,
    label: "reunião prioritária",
    paused: false,
    lastMessage: "Pode ser amanhã às 10h?",
    createdAt: "2026-06-01 09:22",
  },
  {
    id: "lead-2",
    name: "Ana Martins",
    phone: "+55 84 98800-4455",
    email: "ana@empresa.com",
    role: "Diretora / Gestora",
    decision: "Sim, influencio a decisão",
    companySize: "6 a 15",
    problem: "Vaga aberta sem encontrar perfil certo",
    urgency: "Próximos 30 dias",
    status: "waiting_lead_reply" as LeadStatus,
    score: 70,
    label: "quente",
    paused: false,
    lastMessage: "Essa vaga está travando a operação hoje?",
    createdAt: "2026-06-01 10:04",
  },
  {
    id: "lead-3",
    name: "Carlos Souza",
    phone: "+55 11 95555-1000",
    email: "carlos@email.com",
    role: "Candidato",
    decision: "Não participa da decisão",
    companySize: "Ainda não tenho equipe",
    problem: "Quero enviar currículo",
    urgency: "Agora",
    status: "invalid_candidate" as LeadStatus,
    score: -190,
    label: "frio",
    paused: true,
    lastMessage: "Vocês têm vaga?",
    createdAt: "2026-06-01 10:40",
  },
];

const messages = [
  {
    sender: "Lead",
    text: "Olá! Preenchi seu formulário e gostaria de saber mais sobre sua empresa.",
    tone: "lead",
  },
  {
    sender: "IA",
    text: "Olá, Rafael. Recebemos seu diagnóstico aqui da Redde People.\n\nVi que você é decisor, tem uma empresa com 16 a 50 colaboradores e hoje o que mais pesa é contratar errado com frequência.\n\nAntes de te direcionar para uma conversa, preciso entender melhor uma coisa: essas contratações erradas têm afetado mais a operação, o atendimento ao cliente ou a produtividade do time?",
    tone: "ai",
  },
  {
    sender: "Lead",
    text: "Afeta a operação e gera retrabalho. Pode ser amanhã às 10h?",
    tone: "lead",
  },
];

const statusTone: Partial<Record<LeadStatus, string>> = {
  meeting_pending_human_confirmation: "border-amber-200 bg-amber-50 text-amber-800",
  meeting_confirmed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  invalid_candidate: "border-rose-200 bg-rose-50 text-rose-800",
  paused: "border-zinc-200 bg-zinc-100 text-zinc-700",
  waiting_lead_reply: "border-sky-200 bg-sky-50 text-sky-800",
};

function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-1 text-xs font-medium ${
        statusTone[status] ?? "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      {leadStatusLabels[status]}
    </span>
  );
}

export function ReddeDashboard() {
  const selected = demoLeads[0];
  const metrics = [
    { label: "Leads recebidos", value: "38", icon: MessageSquareText },
    { label: "IA em atendimento", value: "21", icon: ShieldCheck },
    { label: "Qualificados", value: "12", icon: UserCheck },
    { label: "Aguardando confirmação", value: "4", icon: CalendarCheck },
    { label: "Confirmadas", value: "7", icon: CheckCircle2 },
    { label: "Pausados", value: "3", icon: PauseCircle },
  ];

  return (
    <main className="min-h-screen bg-[#f7f4ef] text-zinc-950">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#a7342c]">Redde People SDR IA</p>
            <h1 className="text-2xl font-semibold tracking-tight">Painel de qualificação WhatsApp</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
            <span className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2">Bot: (98) 92002-7109</span>
            <span className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2">Humano: (84) 99693-0385</span>
            <button className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-4 text-sm font-medium text-white">
              <Bell size={16} />
              Intervenções
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-6">
        <section className="grid gap-3 rounded-md border border-zinc-200 bg-white p-4 md:grid-cols-[1fr_auto] md:items-end">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-zinc-700">
              E-mail
              <input className="h-10 rounded-md border border-zinc-300 px-3 outline-none focus:border-[#a7342c]" placeholder="sdr@reddepeople.com.br" />
            </label>
            <label className="grid gap-1 text-sm font-medium text-zinc-700">
              Senha
              <input className="h-10 rounded-md border border-zinc-300 px-3 outline-none focus:border-[#a7342c]" placeholder="••••••••" type="password" />
            </label>
          </div>
          <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#a7342c] px-4 text-sm font-semibold text-white">
            <ShieldCheck size={16} />
            Entrar
          </button>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {metrics.map((metric) => (
            <article key={metric.label} className="rounded-md border border-zinc-200 bg-white p-4">
              <metric.icon className="mb-3 text-[#a7342c]" size={20} />
              <p className="text-2xl font-semibold">{metric.value}</p>
              <p className="mt-1 text-sm text-zinc-600">{metric.label}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-md border border-zinc-200 bg-white">
            <div className="grid gap-3 border-b border-zinc-200 p-4 md:grid-cols-[1fr_auto_auto_auto]">
              <label className="flex h-10 items-center gap-2 rounded-md border border-zinc-300 px-3 text-sm">
                <Search size={16} />
                <input className="w-full outline-none" placeholder="Buscar por nome, problema ou telefone" />
              </label>
              <select className="h-10 rounded-md border border-zinc-300 px-3 text-sm">
                <option>Status</option>
                <option>Aguardando confirmação humana</option>
                <option>IA em atendimento</option>
              </select>
              <select className="h-10 rounded-md border border-zinc-300 px-3 text-sm">
                <option>Urgência</option>
                <option>Preciso resolver agora</option>
                <option>Próximos 30 dias</option>
              </select>
              <select className="h-10 rounded-md border border-zinc-300 px-3 text-sm">
                <option>IA pausada?</option>
                <option>Sim</option>
                <option>Não</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Nome</th>
                    <th className="px-4 py-3">Problema principal</th>
                    <th className="px-4 py-3">Urgência</th>
                    <th className="px-4 py-3">Colaboradores</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Última mensagem</th>
                    <th className="px-4 py-3">IA pausada?</th>
                    <th className="px-4 py-3">Criação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {demoLeads.map((lead) => (
                    <tr key={lead.id} className="align-top">
                      <td className="px-4 py-4">
                        <p className="font-medium">{lead.name}</p>
                        <p className="text-xs text-zinc-500">{lead.phone}</p>
                      </td>
                      <td className="px-4 py-4">{lead.problem}</td>
                      <td className="px-4 py-4">{lead.urgency}</td>
                      <td className="px-4 py-4">{lead.companySize}</td>
                      <td className="px-4 py-4">
                        <StatusBadge status={lead.status} />
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold">{lead.score}</p>
                        <p className="text-xs text-zinc-500">{lead.label}</p>
                      </td>
                      <td className="max-w-52 px-4 py-4 text-zinc-600">{lead.lastMessage}</td>
                      <td className="px-4 py-4">{lead.paused ? "Sim" : "Não"}</td>
                      <td className="px-4 py-4 text-zinc-500">{lead.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="grid gap-6">
            <section className="rounded-md border border-zinc-200 bg-white p-4">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{selected.name}</h2>
                  <p className="text-sm text-zinc-600">{selected.phone} · {selected.email}</p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="grid gap-2 text-sm">
                <p><b>Perfil:</b> {selected.role}</p>
                <p><b>Decisão:</b> {selected.decision}</p>
                <p><b>Colaboradores:</b> {selected.companySize}</p>
                <p><b>Problema:</b> {selected.problem}</p>
                <p><b>Urgência:</b> {selected.urgency}</p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-zinc-300 text-sm font-medium">
                  <PauseCircle size={16} />
                  Pausar IA
                </button>
                <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-zinc-300 text-sm font-medium">
                  <PlayCircle size={16} />
                  Retomar IA
                </button>
                <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-zinc-300 text-sm font-medium">
                  <UserCheck size={16} />
                  Assumir
                </button>
                <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#a7342c] text-sm font-semibold text-white">
                  <CalendarCheck size={16} />
                  Confirmar reunião
                </button>
              </div>
            </section>

            <section className="rounded-md border border-zinc-200 bg-white p-4">
              <h2 className="mb-3 text-lg font-semibold">Histórico completo</h2>
              <div className="grid max-h-[420px] gap-3 overflow-y-auto pr-1">
                {messages.map((message, index) => (
                  <div
                    key={`${message.sender}-${index}`}
                    className={`rounded-md border p-3 text-sm ${
                      message.tone === "ai" ? "border-emerald-200 bg-emerald-50" : "border-zinc-200 bg-zinc-50"
                    }`}
                  >
                    <p className="mb-1 text-xs font-semibold uppercase text-zinc-500">{message.sender}</p>
                    <p className="whitespace-pre-line leading-6">{message.text}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-md border border-zinc-200 bg-white p-4">
              <h2 className="mb-3 text-lg font-semibold">Comentários internos</h2>
              <textarea className="min-h-24 w-full rounded-md border border-zinc-300 p-3 text-sm outline-none focus:border-[#a7342c]" placeholder="Lead pediu retorno amanhã" />
              <button className="mt-2 inline-flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-4 text-sm font-medium text-white">
                <Send size={16} />
                Salvar comentário
              </button>
            </section>
          </aside>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-md border border-zinc-200 bg-white p-4">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Clock3 size={18} />
              Reuniões pendentes
            </h2>
            <div className="grid gap-3">
              <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">Rafael Andrade</p>
                    <p className="text-sm text-zinc-700">2026-06-02 · 10:00 · Contratações erradas</p>
                  </div>
                  <div className="flex gap-2">
                    <button className="h-9 rounded-md bg-emerald-700 px-3 text-sm font-medium text-white">Confirmar</button>
                    <button className="h-9 rounded-md border border-zinc-300 px-3 text-sm font-medium">Rejeitar</button>
                    <button className="h-9 rounded-md border border-zinc-300 px-3 text-sm font-medium">Sugerir horário</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-zinc-200 bg-white p-4">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Settings size={18} />
              Configurações
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Número Redde People", "5598920027109"],
                ["Número principal", "5584996930385"],
                ["Horários disponíveis", "Segunda a sexta, 09:00 às 17:00"],
                ["Duração da reunião", "30 minutos"],
                ["Google Calendar", "GOOGLE_CALENDAR_ID"],
                ["Follow-ups", "2h, 24h, 72h, 96h"],
              ].map(([label, value]) => (
                <label key={label} className="grid gap-1 text-sm font-medium text-zinc-700">
                  {label}
                  <input className="h-10 rounded-md border border-zinc-300 px-3 text-zinc-950 outline-none focus:border-[#a7342c]" defaultValue={value} />
                </label>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

