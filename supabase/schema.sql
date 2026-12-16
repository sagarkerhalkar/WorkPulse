-- Next Toppers Command Centre — database schema (Supabase / Postgres)
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to re-run.

create extension if not exists "pgcrypto";

do $$ begin
  create type role_t     as enum ('super_admin', 'core', 'head', 'lead', 'member');
  create type priority_t as enum ('critical', 'high', 'medium', 'low');
  create type status_t   as enum ('assigned', 'acknowledged', 'in_progress', 'blocked', 'on_hold', 'submitted', 'changes_requested', 'approved', 'cancelled');
  create type channel_t  as enum ('app', 'email', 'whatsapp', 'telegram');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------ people
create table if not exists employees (
  id               uuid primary key default gen_random_uuid(),
  auth_user_id     uuid unique references auth.users(id) on delete set null,
  name             text not null,
  email            text not null unique,
  username         text unique,
  role             role_t not null default 'member',
  tech_admin       boolean not null default false,  -- platform maintenance, no business approvals
  title            text not null default '',
  department       text not null default 'General',
  manager_id       uuid references employees(id) on delete set null,
  whatsapp         text,                             -- E.164: +919876543210 (with opt-in)
  telegram_chat_id text,
  city             text not null default '',
  active           boolean not null default true,    -- untick = access revoked, history kept
  joined_at        date not null default current_date
);

-- ------------------------------------------------------------ departments
create table if not exists departments (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  head_id    uuid references employees(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ meetings (Minutes of Meeting)
create table if not exists meetings (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  held_at      timestamptz not null,
  chair_id     uuid not null references employees(id),
  minutes_by   uuid not null references employees(id),
  attendees    uuid[] not null default '{}',
  agenda       text not null default '',
  decisions    text not null default '',
  minutes      text not null default '',
  minutes_link text,
  created_at   timestamptz not null default now(),
  ends_at         timestamptz,
  location        text,
  google_event_id text,   -- Google Calendar event (invites sent from there)
  google_link     text,
  meet_link       text    -- Google Meet link
);
alter table meetings add column if not exists ends_at timestamptz;
alter table meetings add column if not exists location text;
alter table meetings add column if not exists google_event_id text;
alter table meetings add column if not exists google_link text;
alter table meetings add column if not exists meet_link text;

-- ------------------------------------------------------------ tasks
create table if not exists tasks (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique,                 -- NT-2026-001
  title              text not null,
  description        text not null default '',
  assigned_by        uuid not null references employees(id),
  assignee_id        uuid not null references employees(id), -- one accountable owner
  collaborators      uuid[] not null default '{}',
  reviewer_id        uuid not null references employees(id),
  department         text not null,
  meeting_id         uuid references meetings(id) on delete set null,
  priority           priority_t not null default 'medium',
  status             status_t not null default 'assigned',
  created_at         timestamptz not null default now(),
  start_date         timestamptz,
  deadline           timestamptz not null,
  original_deadline  timestamptz not null,                 -- never changes
  extension_count    int not null default 0,
  acknowledged_at    timestamptz,
  started_at         timestamptz,
  submitted_at       timestamptz,
  first_submitted_at timestamptz,
  approved_at        timestamptz,
  cancelled_at       timestamptz,
  delay_reason       text,
  last_activity_at   timestamptz not null default now(),
  documents          jsonb not null default '[]',           -- [{label,url}]
  deliverables       jsonb not null default '[]',           -- [{label,url,by,at}]
  dependencies       uuid[] not null default '{}',
  proof_required     boolean not null default true,    -- chosen when assigning
  calendar_event_id  text                              -- Google Calendar deadline event
);
alter table tasks add column if not exists proof_required boolean not null default true;
alter table tasks add column if not exists calendar_event_id text;
create index if not exists tasks_assignee_idx on tasks(assignee_id, status);
create index if not exists tasks_deadline_idx on tasks(deadline) where status not in ('approved', 'cancelled');
create index if not exists tasks_meeting_idx on tasks(meeting_id);

create table if not exists subtasks (
  id           uuid primary key default gen_random_uuid(),
  task_id      uuid not null references tasks(id) on delete cascade,
  title        text not null,
  deadline     timestamptz,
  done         boolean not null default false,
  completed_at timestamptz,
  position     int not null default 0
);
create index if not exists subtasks_task_idx on subtasks(task_id);

-- Immutable activity log: inserts only (see trigger below)
create table if not exists activity (
  id       uuid primary key default gen_random_uuid(),
  task_id  uuid not null references tasks(id),
  actor_id uuid not null references employees(id),
  action   text not null,
  detail   text,
  at       timestamptz not null default now()
);
create index if not exists activity_task_idx on activity(task_id, at);

create or replace function forbid_change() returns trigger language plpgsql as $$
begin raise exception 'The activity log is append-only'; end $$;
drop trigger if exists activity_immutable on activity;
create trigger activity_immutable before update or delete on activity for each row execute function forbid_change();

-- Tasks are never deleted (restricted deletion): cancel instead
drop trigger if exists tasks_no_delete on tasks;
create trigger tasks_no_delete before delete on tasks for each row execute function forbid_change();

create table if not exists extension_requests (
  id                 uuid primary key default gen_random_uuid(),
  task_id            uuid not null references tasks(id),
  requested_by       uuid not null references employees(id),
  current_deadline   timestamptz not null,
  requested_deadline timestamptz not null,
  reason             text not null,
  status             text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_by         uuid references employees(id),
  decided_at         timestamptz,
  created_at         timestamptz not null default now()
);

create table if not exists notification_log (
  id          uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  task_id     uuid references tasks(id),
  channel     channel_t not null,
  kind        text not null,
  subject     text not null,
  body        text,
  status      text not null check (status in ('sent', 'skipped', 'failed')),
  detail      text,
  dedupe_key  text,
  read_at     timestamptz,
  at          timestamptz not null default now()
);
create index if not exists notification_inbox_idx on notification_log(employee_id, channel, at desc);
create unique index if not exists notification_dedupe_idx on notification_log(dedupe_key) where dedupe_key is not null;

-- ------------------------------------------------------------ security
-- The app reads and writes only from the server (service-role key) after checking the signed-in
-- user's role. RLS is ON with no public policies, so nothing is reachable from a browser directly.
alter table employees          enable row level security;
alter table departments        enable row level security;
alter table meetings           enable row level security;
alter table tasks              enable row level security;
alter table subtasks           enable row level security;
alter table activity           enable row level security;
alter table extension_requests enable row level security;
alter table notification_log   enable row level security;

-- Private bucket for work-proof files (photos, videos, PDFs). Opened only through the app.
insert into storage.buckets (id, name, public, file_size_limit) values ('proofs', 'proofs', false, 26214400)
on conflict (id) do nothing;

-- First admin: just open the app. The first time, it shows a setup screen to create the
-- Super Admin with your own username and password. Add everyone else from Team -> Add person.
