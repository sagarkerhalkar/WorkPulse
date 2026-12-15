-- WorkPulse database schema (Supabase / Postgres)
-- Run in Supabase: SQL Editor -> New query -> paste -> Run.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- types
do $$ begin
  create type role_t as enum ('admin', 'manager', 'employee');
  create type priority_t as enum ('low', 'medium', 'high', 'critical');
  create type status_t as enum ('not_started', 'in_progress', 'completed', 'rework');
  create type proof_t as enum ('link', 'photo', 'video');
  create type channel_t as enum ('email', 'whatsapp', 'telegram');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- employees
create table if not exists employees (
  id               uuid primary key default gen_random_uuid(),
  auth_user_id     uuid unique references auth.users(id) on delete set null,
  name             text not null,
  email            text not null unique,
  username         text unique,         -- optional short login ID, e.g. "ananya"
  role             role_t not null default 'employee',
  title            text not null default '',
  department       text not null default 'General',
  manager_id       uuid references employees(id) on delete set null,
  whatsapp         text,            -- E.164, e.g. +919876543210
  telegram_chat_id text,            -- filled automatically by the Telegram bot
  city             text not null default '',
  active           boolean not null default true,
  joined_at        date not null default current_date,
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------- tasks
create table if not exists tasks (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  description    text not null default '',
  priority       priority_t not null default 'medium',
  status         status_t not null default 'not_started',
  assigned_by    uuid not null references employees(id),
  assigned_to    uuid not null references employees(id),
  department     text not null default 'General',
  deadline       timestamptz not null,
  created_at     timestamptz not null default now(),
  started_at     timestamptz,
  completed_at   timestamptz,
  rating         smallint check (rating between 1 and 5),
  review_comment text
);
create index if not exists tasks_assigned_to_idx on tasks(assigned_to, status);
create index if not exists tasks_deadline_idx on tasks(deadline) where status <> 'completed';
create index if not exists tasks_created_idx on tasks(created_at desc);

-- If you created the tables with an older version of this file, this adds the new column safely
alter table employees add column if not exists username text unique;

-- Timeline: every status change = when / from / who
create table if not exists task_updates (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references tasks(id) on delete cascade,
  from_status status_t,
  to_status   status_t not null,
  by          uuid not null references employees(id),
  note        text,
  at          timestamptz not null default now()
);
create index if not exists task_updates_task_idx on task_updates(task_id, at);

-- Proof of work: link / photo / video
create table if not exists task_proofs (
  id      uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks(id) on delete cascade,
  kind    proof_t not null,
  url     text not null,
  label   text,
  by      uuid not null references employees(id),
  at      timestamptz not null default now()
);

-- Every message we send, for audit ("was the reminder actually sent?")
create table if not exists notification_log (
  id          uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  channel     channel_t not null,
  kind        text not null,
  subject     text not null,
  status      text not null check (status in ('sent', 'skipped', 'failed')),
  detail      text,
  at          timestamptz not null default now()
);
create index if not exists notification_log_at_idx on notification_log(at desc);

-- ---------------------------------------------------------------- security
-- The web app talks to the database only from the server with the service-role key,
-- after checking the signed-in user and their role. RLS is enabled with read-only
-- policies so that nothing is writable directly from a browser with the anon key.
alter table employees        enable row level security;
alter table tasks            enable row level security;
alter table task_updates     enable row level security;
alter table task_proofs      enable row level security;
alter table notification_log enable row level security;

create or replace function current_employee_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from employees where auth_user_id = auth.uid()
$$;

drop policy if exists "employees readable by signed-in staff" on employees;
create policy "employees readable by signed-in staff" on employees for select to authenticated using (true);

drop policy if exists "own or assigned tasks" on tasks;
create policy "own or assigned tasks" on tasks for select to authenticated
  using (assigned_to = current_employee_id() or assigned_by = current_employee_id()
         or exists (select 1 from employees e where e.id = current_employee_id() and e.role = 'admin'));

-- ---------------------------------------------------------------- storage for proofs
insert into storage.buckets (id, name, public) values ('proofs', 'proofs', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------- first admin
-- Nothing to do here. Open the app: the first time, it shows a setup screen where you create
-- the admin (CEO) with your own username and password. After that, add people from Team -> Add person.
