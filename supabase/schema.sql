create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'viewer' check (role in ('admin', 'sdr', 'viewer')),
  full_name text,
  created_at timestamptz default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  full_name text,
  phone_number text not null unique,
  email text,
  role_type text,
  decision_involvement text,
  company_size text,
  main_problem text,
  urgency text,
  source text default 'meta_instant_form_whatsapp',
  raw_form_message text,
  status text default 'new',
  score integer default 0,
  score_label text,
  ai_paused boolean default false,
  ai_pause_reason text,
  ai_paused_by uuid,
  ai_paused_at timestamptz,
  ai_resumed_by uuid,
  ai_resumed_at timestamptz,
  assigned_to uuid,
  last_message_at timestamptz,
  last_ai_message_at timestamptz,
  last_human_message_at timestamptz,
  followup_count integer default 0,
  next_followup_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade unique,
  channel text default 'whatsapp',
  whatsapp_phone_number text,
  status text default 'open',
  ai_enabled boolean default true,
  human_takeover boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade,
  lead_id uuid references leads(id) on delete cascade,
  sender_type text not null check (sender_type in ('lead', 'ai', 'human', 'system')),
  sender_name text,
  message_type text default 'text',
  content text not null,
  whatsapp_message_id text unique,
  raw_payload jsonb,
  created_at timestamptz default now()
);

create table if not exists lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  user_id uuid,
  note text not null,
  created_at timestamptz default now()
);

create table if not exists meeting_requests (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  requested_date date,
  requested_start_time time,
  requested_end_time time,
  timezone text default 'America/Sao_Paulo',
  status text default 'pending_human_confirmation' check (
    status in ('pending_human_confirmation', 'confirmed', 'rejected', 'cancelled', 'rescheduled')
  ),
  google_calendar_event_id text,
  confirmed_by uuid,
  confirmed_at timestamptz,
  rejected_by uuid,
  rejected_at timestamptz,
  rejection_reason text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists business_hours (
  id uuid primary key default gen_random_uuid(),
  day_of_week integer not null,
  start_time time not null,
  end_time time not null,
  is_active boolean default true
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  lead_id uuid,
  action text not null,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz default now()
);

create index if not exists messages_lead_id_created_at_idx on messages (lead_id, created_at);
create index if not exists meeting_requests_status_date_idx on meeting_requests (status, requested_date, requested_start_time);
create index if not exists leads_status_idx on leads (status);
create index if not exists leads_next_followup_idx on leads (next_followup_at) where next_followup_at is not null;

insert into business_hours (day_of_week, start_time, end_time, is_active)
values
(1, '09:00', '17:00', true),
(2, '09:00', '17:00', true),
(3, '09:00', '17:00', true),
(4, '09:00', '17:00', true),
(5, '09:00', '17:00', true),
(6, '09:00', '17:00', false),
(0, '09:00', '17:00', false)
on conflict do nothing;

create or replace function touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists leads_touch_updated_at on leads;
create trigger leads_touch_updated_at before update on leads
for each row execute function touch_updated_at();

drop trigger if exists conversations_touch_updated_at on conversations;
create trigger conversations_touch_updated_at before update on conversations
for each row execute function touch_updated_at();

drop trigger if exists meeting_requests_touch_updated_at on meeting_requests;
create trigger meeting_requests_touch_updated_at before update on meeting_requests
for each row execute function touch_updated_at();

alter table profiles enable row level security;
alter table leads enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table lead_notes enable row level security;
alter table meeting_requests enable row level security;
alter table business_hours enable row level security;
alter table audit_logs enable row level security;

create or replace function current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from profiles where id = auth.uid()), 'viewer');
$$;

create policy "Users can read their own profile" on profiles for select to authenticated using (id = auth.uid());
create policy "Admin can read all profiles" on profiles for select to authenticated using (current_user_role() = 'admin');
create policy "Admin can manage profiles" on profiles for all to authenticated using (current_user_role() = 'admin') with check (current_user_role() = 'admin');
create policy "Service role manages profiles" on profiles for all to service_role using (true) with check (true);

create policy "Authenticated users can read operational data" on leads for select to authenticated using (true);
create policy "SDR and admin can update leads" on leads for update to authenticated using (current_user_role() in ('admin', 'sdr'));
create policy "Service role manages leads" on leads for all to service_role using (true) with check (true);

create policy "Authenticated users can read conversations" on conversations for select to authenticated using (true);
create policy "Service role manages conversations" on conversations for all to service_role using (true) with check (true);

create policy "Authenticated users can read messages" on messages for select to authenticated using (true);
create policy "SDR and admin can add human messages" on messages for insert to authenticated with check (current_user_role() in ('admin', 'sdr'));
create policy "Service role manages messages" on messages for all to service_role using (true) with check (true);

create policy "Authenticated users can read notes" on lead_notes for select to authenticated using (true);
create policy "SDR and admin can add notes" on lead_notes for insert to authenticated with check (current_user_role() in ('admin', 'sdr'));
create policy "Service role manages notes" on lead_notes for all to service_role using (true) with check (true);

create policy "Authenticated users can read meetings" on meeting_requests for select to authenticated using (true);
create policy "SDR and admin can update meetings" on meeting_requests for update to authenticated using (current_user_role() in ('admin', 'sdr'));
create policy "Service role manages meetings" on meeting_requests for all to service_role using (true) with check (true);

create policy "Authenticated users can read business hours" on business_hours for select to authenticated using (true);
create policy "Admin can update business hours" on business_hours for all to authenticated using (current_user_role() = 'admin') with check (current_user_role() = 'admin');
create policy "Service role manages business hours" on business_hours for all to service_role using (true) with check (true);

create policy "Admin can read audit logs" on audit_logs for select to authenticated using (current_user_role() = 'admin');
create policy "Service role manages audit logs" on audit_logs for all to service_role using (true) with check (true);
