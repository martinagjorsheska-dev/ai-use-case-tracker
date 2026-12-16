-- 0002_security.sql
-- Security for the AI Use-Case Tracker. The rules live in the database, not the frontend.
--   * is_manager() helper
--   * sign-up trigger: every new account gets a profile with role 'employee'
--   * review-fields trigger: only managers can set status / manager_comment
--   * Row Level Security on every table
--   * table/column privileges: nobody can change their own role
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- is_manager(): true when the logged-in user has role 'manager'.
-- SECURITY DEFINER so it can read profiles without hitting profiles' own RLS
-- (otherwise the profiles policy that calls it would recurse).
-- ---------------------------------------------------------------------------
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'manager'
  );
$$;

revoke execute on function public.is_manager() from public, anon;
grant  execute on function public.is_manager() to authenticated;

-- ---------------------------------------------------------------------------
-- Sign-up trigger: create the profile. Role is ALWAYS 'employee' here; whatever
-- the browser sends in the sign-up metadata is ignored except full_name.
-- Managers are promoted by hand in the Supabase dashboard.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(new.email, '@', 1)
    ),
    'employee'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Review fields trigger on use_cases.
-- RLS decides WHICH ROWS a user can touch, not which columns, so this trigger
-- guards the columns:
--   insert by a non-manager  -> status forced to 'Idea', manager_comment cleared
--   update by a non-manager  -> changing status or manager_comment is an error
--   update by a manager of someone else's row -> only status / manager_comment may change
--   nobody may move a use case to another author
-- Requests with no logged-in user (SQL editor, dashboard) are admin work and pass.
-- ---------------------------------------------------------------------------
create or replace function public.protect_review_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  manager boolean;
begin
  if uid is null then
    return new;
  end if;

  manager := public.is_manager();

  if tg_op = 'INSERT' then
    if not manager then
      new.status := 'Idea';
      new.manager_comment := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'The author of a use case cannot be changed'
      using errcode = '42501';
  end if;

  if not manager then
    if new.status is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only a manager can change the status or the manager comment'
        using errcode = '42501';
    end if;
  elsif old.user_id <> uid then
    if new.title                is distinct from old.title
       or new.problem              is distinct from old.problem
       or new.ai_tool              is distinct from old.ai_tool
       or new.department_id        is distinct from old.department_id
       or new.hours_saved_per_week is distinct from old.hours_saved_per_week then
      raise exception 'A manager can only change the status and the comment on another person''s use case'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_review_fields on public.use_cases;
create trigger protect_review_fields
  before insert or update on public.use_cases
  for each row execute function public.protect_review_fields();

-- ---------------------------------------------------------------------------
-- Privileges. Not-logged-in visitors (anon) get nothing. Logged-in users may
-- read departments, read profiles, and update only full_name / department_id
-- on profiles -- so `role` can never be changed from the app.
-- ---------------------------------------------------------------------------
revoke all on public.departments, public.profiles, public.use_cases from anon;

revoke insert, update, delete on public.departments from authenticated;
grant  select                 on public.departments to authenticated;

revoke insert, update, delete on public.profiles from authenticated;
grant  select                 on public.profiles to authenticated;
grant  update (full_name, department_id) on public.profiles to authenticated;

grant select, insert, update, delete on public.use_cases to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- departments: every logged-in user can read
drop policy if exists "departments: logged-in users can read" on public.departments;
create policy "departments: logged-in users can read"
  on public.departments for select
  to authenticated
  using (true);

-- profiles: read your own; managers read all (to show author names)
drop policy if exists "profiles: read own, managers read all" on public.profiles;
create policy "profiles: read own, managers read all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

-- profiles: update your own row (column privileges above limit it to name + department)
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- use_cases: read your own; managers read all
drop policy if exists "use_cases: read own, managers read all" on public.use_cases;
create policy "use_cases: read own, managers read all"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

-- use_cases: create only as yourself
drop policy if exists "use_cases: create own" on public.use_cases;
create policy "use_cases: create own"
  on public.use_cases for insert
  to authenticated
  with check (user_id = (select auth.uid()));

-- use_cases: update your own; managers any row (the trigger limits which columns)
drop policy if exists "use_cases: update own, managers update all" on public.use_cases;
create policy "use_cases: update own, managers update all"
  on public.use_cases for update
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

-- use_cases: delete only your own
drop policy if exists "use_cases: delete own" on public.use_cases;
create policy "use_cases: delete own"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()));
