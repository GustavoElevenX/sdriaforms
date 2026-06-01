"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
import { getSupabaseBrowser } from "@/lib/integrations/supabase";
import { leadStatusLabels } from "@/lib/redde/constants";
import type { ConversationMessage, Lead, LeadStatus, MeetingRequest } from "@/lib/redde/types";

type NoteRow = {
  id: string;
  note: string;
  created_at: string;
};

type ConversationRow = {
  id: string;
  lead_id: string;
};

type MeetingRow = MeetingRequest & {
  leads?: Lead;
};

const statusTone: Partial<Record<LeadStatus, string>> = {
  meeting_pending_human_confirmation: "border-amber-200 bg-amber-50 text-amber-800",
  meeting_confirmed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  invalid_candidate: "border-rose-200 bg-rose-50 text-rose-800",
  paused: "border-zinc-200 bg-zinc-100 text-zinc-700",
  waiting_lead_reply: "border-sky-200 bg-sky-50 text-sky-800",
  human_took_over: "border-violet-200 bg-violet-50 text-violet-800",
};

const statusOptions = Object.keys(leadStatusLabels) as LeadStatus[];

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

function formatDate(date?: string) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function ReddeDashboard() {
  const supabase = useMemo(() => getSupabaseBrowser(), []);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [meetings, setMeetings] = useState<MeetingRow[]>([]);
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [note, setNote] = useState("");
  const [manualMessage, setManualMessage] = useState("");
  const [rejectSuggestion, setRejectSuggestion] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const selected = leads.find((lead) => lead.id === selectedLeadId) ?? leads[0];
  const selectedConversation = selected
    ? conversations.find((conversation) => conversation.lead_id === selected.id)
    : undefined;
  const selectedMeeting = selected
    ? meetings.find((meeting) => meeting.lead_id === selected.id && meeting.status === "pending_human_confirmation")
    : undefined;

  const filteredLeads = leads.filter((lead) => {
    const text = `${lead.full_name ?? ""} ${lead.phone_number ?? ""} ${lead.main_problem ?? ""}`.toLowerCase();
    const matchesQuery = text.includes(query.toLowerCase());
    const matchesStatus = statusFilter ? lead.status === statusFilter : true;
    return matchesQuery && matchesStatus;
  });

  const metrics = [
    { label: "Leads recebidos", value: leads.length, icon: MessageSquareText },
    { label: "IA em atendimento", value: leads.filter((lead) => lead.status === "ai_active").length, icon: ShieldCheck },
    { label: "Qualificados", value: leads.filter((lead) => lead.status === "qualified").length, icon: UserCheck },
    {
      label: "Aguardando confirmação",
      value: leads.filter((lead) => lead.status === "meeting_pending_human_confirmation").length,
      icon: CalendarCheck,
    },
    { label: "Confirmadas", value: leads.filter((lead) => lead.status === "meeting_confirmed").length, icon: CheckCircle2 },
    { label: "Pausados", value: leads.filter((lead) => lead.ai_paused || lead.status === "paused").length, icon: PauseCircle },
  ];

  const loadData = useCallback(async () => {
    if (!supabase) return;
    const [{ data: leadRows }, { data: meetingRows }, { data: conversationRows }] = await Promise.all([
      supabase.from("leads").select("*").order("created_at", { ascending: false }),
      supabase
        .from("meeting_requests")
        .select("*, leads(*)")
        .eq("status", "pending_human_confirmation")
        .order("requested_date", { ascending: true }),
      supabase.from("conversations").select("id, lead_id"),
    ]);

    const nextLeads = (leadRows ?? []) as Lead[];
    setLeads(nextLeads);
    setMeetings((meetingRows ?? []) as MeetingRow[]);
    setConversations((conversationRows ?? []) as ConversationRow[]);
    setSelectedLeadId((current) => current ?? nextLeads[0]?.id ?? null);
  }, [supabase]);

  const loadLeadDetail = useCallback(async (leadId: string) => {
    if (!supabase) return;
    const [{ data: messageRows }, { data: noteRows }] = await Promise.all([
      supabase.from("messages").select("*").eq("lead_id", leadId).order("created_at", { ascending: true }),
      supabase.from("lead_notes").select("*").eq("lead_id", leadId).order("created_at", { ascending: false }),
    ]);
    setMessages((messageRows ?? []) as ConversationMessage[]);
    setNotes((noteRows ?? []) as NoteRow[]);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const token = data.session?.access_token ?? null;
      setSessionToken(token);
      if (token) void loadData();
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionToken(session?.access_token ?? null);
      if (session?.access_token) void loadData();
    });

    return () => subscription.subscription.unsubscribe();
  }, [loadData, supabase]);

  useEffect(() => {
    if (!selected?.id) return;
    const leadId = selected.id;
    queueMicrotask(() => {
      void loadLeadDetail(leadId);
    });
  }, [loadLeadDetail, selected?.id]);

  async function login() {
    if (!supabase) return;
    setLoading(true);
    setNotice("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) setNotice(error.message);
  }

  async function apiPost(path: string, body: Record<string, unknown> = {}) {
    if (!sessionToken) {
      setNotice("Faça login para executar esta ação.");
      return;
    }

    setLoading(true);
    setNotice("");
    const response = await fetch(path, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sessionToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    setLoading(false);

    if (!response.ok) {
      setNotice(data.error ?? "Não foi possível executar a ação.");
      return;
    }

    setNotice("Ação concluída.");
    await loadData();
    if (selected) await loadLeadDetail(selected.id);
  }

  async function addNote() {
    if (!selected || !note.trim()) return;
    await apiPost(`/api/leads/${selected.id}/notes`, { note });
    setNote("");
  }

  async function sendManualMessage() {
    if (!selected || !manualMessage.trim()) return;
    await apiPost("/api/whatsapp/send-message", {
      to: selected.phone_number,
      message: manualMessage,
      lead_id: selected.id,
      conversation_id: selectedConversation?.id,
    });
    setManualMessage("");
  }

  if (!supabase) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f4ef] p-6 text-zinc-950">
        <section className="max-w-lg rounded-md border border-zinc-200 bg-white p-6">
          <h1 className="text-xl font-semibold">Configuração pendente</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` para carregar o painel com dados reais.
          </p>
        </section>
      </main>
    );
  }

  if (!sessionToken) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f4ef] p-6 text-zinc-950">
        <section className="w-full max-w-md rounded-md border border-zinc-200 bg-white p-6">
          <p className="text-sm font-semibold text-[#a7342c]">Redde People SDR IA</p>
          <h1 className="mt-1 text-2xl font-semibold">Entrar no painel</h1>
          <div className="mt-6 grid gap-3">
            <input
              className="h-11 rounded-md border border-zinc-300 px-3 outline-none focus:border-[#a7342c]"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="E-mail"
              value={email}
            />
            <input
              className="h-11 rounded-md border border-zinc-300 px-3 outline-none focus:border-[#a7342c]"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Senha"
              type="password"
              value={password}
            />
            <button
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#a7342c] px-4 text-sm font-semibold text-white disabled:opacity-60"
              disabled={loading}
              onClick={login}
            >
              <ShieldCheck size={16} />
              Entrar
            </button>
          </div>
          {notice ? <p className="mt-4 text-sm text-rose-700">{notice}</p> : null}
        </section>
      </main>
    );
  }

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
        {notice ? (
          <div className="rounded-md border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-700">{notice}</div>
        ) : null}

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
            <div className="grid gap-3 border-b border-zinc-200 p-4 md:grid-cols-[1fr_auto]">
              <label className="flex h-10 items-center gap-2 rounded-md border border-zinc-300 px-3 text-sm">
                <Search size={16} />
                <input
                  className="w-full outline-none"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar por nome, problema ou telefone"
                  value={query}
                />
              </label>
              <select
                className="h-10 rounded-md border border-zinc-300 px-3 text-sm"
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                <option value="">Todos os status</option>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {leadStatusLabels[status]}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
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
                  {filteredLeads.map((lead) => (
                    <tr
                      key={lead.id}
                      className={`cursor-pointer align-top hover:bg-zinc-50 ${selected?.id === lead.id ? "bg-red-50/40" : ""}`}
                      onClick={() => setSelectedLeadId(lead.id)}
                    >
                      <td className="px-4 py-4">
                        <p className="font-medium">{lead.full_name ?? "Sem nome"}</p>
                        <p className="text-xs text-zinc-500">{lead.phone_number}</p>
                      </td>
                      <td className="px-4 py-4">{lead.main_problem ?? "-"}</td>
                      <td className="px-4 py-4">{lead.urgency ?? "-"}</td>
                      <td className="px-4 py-4">{lead.company_size ?? "-"}</td>
                      <td className="px-4 py-4">
                        <StatusBadge status={lead.status} />
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold">{lead.score}</p>
                        <p className="text-xs text-zinc-500">{lead.score_label ?? "-"}</p>
                      </td>
                      <td className="px-4 py-4 text-zinc-600">{formatDate(lead.last_message_at)}</td>
                      <td className="px-4 py-4">{lead.ai_paused ? "Sim" : "Não"}</td>
                      <td className="px-4 py-4 text-zinc-500">{formatDate(lead.created_at)}</td>
                    </tr>
                  ))}
                  {filteredLeads.length === 0 ? (
                    <tr>
                      <td className="px-4 py-6 text-zinc-500" colSpan={9}>
                        Nenhum lead encontrado.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="grid gap-6">
            <section className="rounded-md border border-zinc-200 bg-white p-4">
              {selected ? (
                <>
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold">{selected.full_name ?? "Sem nome"}</h2>
                      <p className="text-sm text-zinc-600">
                        {selected.phone_number} · {selected.email ?? "sem e-mail"}
                      </p>
                    </div>
                    <StatusBadge status={selected.status} />
                  </div>

                  <div className="grid gap-2 text-sm">
                    <p><b>Perfil:</b> {selected.role_type ?? "-"}</p>
                    <p><b>Decisão:</b> {selected.decision_involvement ?? "-"}</p>
                    <p><b>Colaboradores:</b> {selected.company_size ?? "-"}</p>
                    <p><b>Problema:</b> {selected.main_problem ?? "-"}</p>
                    <p><b>Urgência:</b> {selected.urgency ?? "-"}</p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-zinc-300 text-sm font-medium" disabled={loading} onClick={() => apiPost(`/api/leads/${selected.id}/pause-ai`, { reason: "SDR pausou no painel" })}>
                      <PauseCircle size={16} />
                      Pausar IA
                    </button>
                    <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-zinc-300 text-sm font-medium" disabled={loading} onClick={() => apiPost(`/api/leads/${selected.id}/resume-ai`, { send_contextual_message: false })}>
                      <PlayCircle size={16} />
                      Retomar IA
                    </button>
                    <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-zinc-300 text-sm font-medium" disabled={loading} onClick={() => apiPost(`/api/leads/${selected.id}/take-over`)}>
                      <UserCheck size={16} />
                      Assumir
                    </button>
                    <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#a7342c] text-sm font-semibold text-white disabled:opacity-60" disabled={loading || !selectedMeeting} onClick={() => selectedMeeting && apiPost(`/api/meetings/${selectedMeeting.id}/confirm`)}>
                      <CalendarCheck size={16} />
                      Confirmar reunião
                    </button>
                  </div>

                  <label className="mt-4 grid gap-1 text-sm font-medium text-zinc-700">
                    Alterar status
                    <select className="h-10 rounded-md border border-zinc-300 px-3" value={selected.status} onChange={(event) => apiPost(`/api/leads/${selected.id}/status`, { status: event.target.value })}>
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>{leadStatusLabels[status]}</option>
                      ))}
                    </select>
                  </label>
                </>
              ) : (
                <p className="text-sm text-zinc-500">Selecione um lead.</p>
              )}
            </section>

            <section className="rounded-md border border-zinc-200 bg-white p-4">
              <h2 className="mb-3 text-lg font-semibold">Histórico completo</h2>
              <div className="grid max-h-[420px] gap-3 overflow-y-auto pr-1">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`rounded-md border p-3 text-sm ${
                      message.sender_type === "ai" ? "border-emerald-200 bg-emerald-50" : "border-zinc-200 bg-zinc-50"
                    }`}
                  >
                    <p className="mb-1 text-xs font-semibold uppercase text-zinc-500">{message.sender_type}</p>
                    <p className="whitespace-pre-line leading-6">{message.content}</p>
                  </div>
                ))}
                {messages.length === 0 ? <p className="text-sm text-zinc-500">Sem mensagens registradas.</p> : null}
              </div>
            </section>

            <section className="rounded-md border border-zinc-200 bg-white p-4">
              <h2 className="mb-3 text-lg font-semibold">Mensagem manual</h2>
              <textarea className="min-h-24 w-full rounded-md border border-zinc-300 p-3 text-sm outline-none focus:border-[#a7342c]" onChange={(event) => setManualMessage(event.target.value)} placeholder="Mensagem para o lead" value={manualMessage} />
              <button className="mt-2 inline-flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-4 text-sm font-medium text-white disabled:opacity-60" disabled={loading || !selected} onClick={sendManualMessage}>
                <Send size={16} />
                Enviar pelo WhatsApp
              </button>
            </section>

            <section className="rounded-md border border-zinc-200 bg-white p-4">
              <h2 className="mb-3 text-lg font-semibold">Comentários internos</h2>
              <textarea className="min-h-24 w-full rounded-md border border-zinc-300 p-3 text-sm outline-none focus:border-[#a7342c]" onChange={(event) => setNote(event.target.value)} placeholder="Lead pediu retorno amanhã" value={note} />
              <button className="mt-2 inline-flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-4 text-sm font-medium text-white disabled:opacity-60" disabled={loading || !selected} onClick={addNote}>
                <Send size={16} />
                Salvar comentário
              </button>
              <div className="mt-4 grid gap-2">
                {notes.map((item) => (
                  <p key={item.id} className="rounded-md border border-zinc-200 bg-zinc-50 p-3 text-sm">
                    {item.note}
                  </p>
                ))}
              </div>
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
              {meetings.map((meeting) => (
                <div key={meeting.id} className="rounded-md border border-amber-200 bg-amber-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{meeting.leads?.full_name ?? meeting.lead_id}</p>
                      <p className="text-sm text-zinc-700">
                        {meeting.requested_date} · {meeting.requested_start_time?.slice(0, 5)} · {meeting.leads?.main_problem ?? "-"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button className="h-9 rounded-md bg-emerald-700 px-3 text-sm font-medium text-white" disabled={loading} onClick={() => apiPost(`/api/meetings/${meeting.id}/confirm`)}>
                        Confirmar
                      </button>
                      <button className="h-9 rounded-md border border-zinc-300 px-3 text-sm font-medium" disabled={loading} onClick={() => apiPost(`/api/meetings/${meeting.id}/reject`, { reason: "Horário indisponível", suggested_time: rejectSuggestion || undefined })}>
                        Rejeitar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {meetings.length === 0 ? <p className="text-sm text-zinc-500">Nenhuma reunião aguardando confirmação.</p> : null}
              <input className="h-10 rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-[#a7342c]" onChange={(event) => setRejectSuggestion(event.target.value)} placeholder="Sugestão para rejeição: 04/06 às 10h" value={rejectSuggestion} />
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
