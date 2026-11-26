-- Execute no SQL Editor do Supabase.
create extension if not exists pgcrypto;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  phone text not null,
  email text,
  source text,
  project text,
  income numeric,
  stage text not null default 'Novo',
  priority text not null default 'Média',
  status text not null default 'Ativo',
  notes text,
  last_contact date,
  next_contact date,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  title text not null default 'Retorno',
  due_date date not null,
  due_time time,
  priority text not null default 'Média',
  status text not null default 'Pendente',
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  channel text,
  summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists leads_user_name_idx on public.leads(user_id, name);
create index if not exists leads_user_phone_idx on public.leads(user_id, phone);
create index if not exists tasks_user_due_idx on public.tasks(user_id, due_date, status);
create index if not exists activities_lead_date_idx on public.activities(lead_id, created_at desc);

alter table public.leads enable row level security;
alter table public.tasks enable row level security;
alter table public.activities enable row level security;

create policy "Leads: owner access" on public.leads for all
using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Tasks: owner access" on public.tasks for all
using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Activities: owner access" on public.activities for all
using (auth.uid() = user_id) with check (auth.uid() = user_id);
