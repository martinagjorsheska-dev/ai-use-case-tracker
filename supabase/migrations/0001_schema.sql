-- 0001_schema.sql
-- Tables, data checks and the updated_at trigger for the AI Use-Case Tracker.
-- Table and column names follow the project spec. Safe to run more than once.

-- ---------------------------------------------------------------------------
-- departments
-- ---------------------------------------------------------------------------
create table if not exists public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

insert into public.departments (name)
values ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT')
on conflict (name) do nothing;

-- ---------------------------------------------------------------------------
-- profiles (one row per login account, created by a trigger on sign-up)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text,
  department_id uuid references public.departments (id) on delete set null,
  role          text not null default 'employee'
                check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- use_cases
-- ---------------------------------------------------------------------------
create table if not exists public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid()
                       references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null
                       check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  department_id        uuid not null references public.departments (id),
  hours_saved_per_week numeric not null default 0
                       check (hours_saved_per_week >= 0),
  status               text not null default 'Idea'
                       check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists use_cases_user_id_idx       on public.use_cases (user_id);
create index if not exists use_cases_department_id_idx on public.use_cases (department_id);
create index if not exists use_cases_status_idx        on public.use_cases (status);

-- ---------------------------------------------------------------------------
-- updated_at: set on every change
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.use_cases;
create trigger set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();
