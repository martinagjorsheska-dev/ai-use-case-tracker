-- 0004_category.sql
-- Stretch goal: AI auto-categorisation.
--   * use_cases.category: one of a fixed list, filled in by the Edge Function
--     `categorize-use-case` (Claude picks the category). Null = not categorised yet.
--   * protect_review_fields() now also guards category: no logged-in user
--     (employee or manager) may set or change it. Only the Edge Function can,
--     because it writes with the service-role key, which exists only on
--     Supabase's servers (auth.uid() is null there, so the trigger lets it through).

alter table public.use_cases
  add column if not exists category text
  check (category in ('Writing', 'Analysis', 'Customer support', 'Coding', 'Research', 'Automation', 'Other'));

create or replace function public.protect_review_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  manager boolean;
begin
  -- No logged-in user: the SQL editor, seed.sql, or the Edge Function (service role).
  if uid is null then
    return new;
  end if;

  manager := public.is_manager();

  if tg_op = 'INSERT' then
    if not manager then
      new.status := 'Idea';
      new.manager_comment := null;
    end if;
    new.category := null;   -- only the AI sets the category
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'The author of a use case cannot be changed'
      using errcode = '42501';
  end if;

  if new.category is distinct from old.category then
    raise exception 'The category is set by AI and cannot be changed by hand'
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
