# Redde People SDR IA

MVP para qualificação de leads da Redde People vindos de formulário instantâneo Meta Ads e conversa no WhatsApp.

## Entregue nesta versão

- Painel SDR com login visual, dashboard, lista de leads, detalhe do lead, histórico, comentários, ações de IA, reuniões pendentes e configurações.
- Painel conectado ao Supabase Auth e às tabelas `leads`, `messages`, `lead_notes`, `meeting_requests` e `conversations`.
- Rotas internas protegidas por token Supabase Auth; apenas perfis `admin` e `sdr` executam ações operacionais.
- Webhook WhatsApp Cloud API em `GET/POST /api/webhooks/whatsapp`.
- Parser tolerante para mensagens do formulário Meta em `parseLeadFormMessage`.
- Scoring simples com labels `frio`, `morno`, `quente` e `reuniao_prioritaria`.
- Resposta contextual inicial e prompt principal da Redde People para OpenAI.
- Tratamento de candidatos, preço, pedido de humano e reunião.
- Criação de reunião pendente para confirmação humana, sem confirmação automática no MVP.
- Confirmação e rejeição de reunião salvam a mensagem no histórico; rejeição pode avisar o lead com novo horário sugerido.
- Verificação de disponibilidade local e Google Calendar.
- Endpoints para pausar/retomar IA, comentários, envio WhatsApp, confirmação e rejeição de reunião.
- Cron de follow-up a cada 15 minutos, com limite de 4 tentativas.
- Schema Supabase/Postgres com tabelas, índices e RLS inicial.

## Rodar localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`.

## Configuração

Copie `.env.example` para `.env.local` e preencha:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_VERIFY_TOKEN=
GOOGLE_CALENDAR_ID=
```

Enquanto o e-mail da Paula não for definido, deixe `GOOGLE_CALENDAR_ID=` vazio.

## Supabase

Execute `supabase/schema.sql` no SQL Editor do Supabase. O schema cria:

- `leads`
- `conversations`
- `messages`
- `lead_notes`
- `meeting_requests`
- `business_hours`
- `audit_logs`
- `profiles`

Os horários padrão são segunda a sexta, 09:00 às 17:00, com sábado e domingo inativos.

## Rotas principais

- `GET /api/webhooks/whatsapp`: validação do webhook Meta.
- `POST /api/webhooks/whatsapp`: recebe mensagens, salva histórico, cria lead, responde com IA e aciona humano quando necessário.
- `POST /api/ai/process-message`: processa mensagem já associada a lead/conversa.
- `POST /api/whatsapp/send-message`: envia mensagem manual.
- `POST /api/leads/:id/pause-ai`: pausa IA do lead.
- `POST /api/leads/:id/resume-ai`: retoma IA do lead.
- `POST /api/leads/:id/notes`: cria comentário interno.
- `POST /api/leads/:id/take-over`: marca humano como responsável e pausa IA.
- `POST /api/leads/:id/status`: altera status do lead.
- `POST /api/meetings/:id/confirm`: revalida conflito, cria evento Calendar e confirma ao lead.
- `POST /api/meetings/:id/reject`: rejeita horário.
- `GET /api/cron/followups`: rotina agendada de follow-up.

Todas as rotas acima, exceto o webhook, exigem autenticação. Rotas de ação exigem perfil `admin` ou `sdr`. A rota de cron exige `CRON_SECRET`.

## Observações de produção

- Crie registros em `profiles` para os usuários do Supabase Auth com `role = 'admin'` ou `role = 'sdr'`.
- Configure `CRON_SECRET`; sem esse valor a rota de follow-up retorna erro.
- O Google Calendar recebe horários com offset `-03:00` e `timeZone = America/Sao_Paulo`. Valide no ambiente real que uma solicitação de 10h aparece no Calendar às 10h de Brasília.

## Testes

```bash
npm run test
npm run typecheck
npm run lint
```
