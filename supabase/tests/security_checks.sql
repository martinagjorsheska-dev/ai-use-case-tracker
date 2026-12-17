-- security_checks.sql
-- Tests every security rule by pretending to be different users inside the database.
-- Run it in the Supabase SQL Editor AFTER all migrations. It creates three throwaway
-- accounts (employee A, employee B, manager M), runs the checks, then deletes them again.
-- The result is a table: every row should say passed = true.

drop table if exists security_test_results;
create temp table security_test_results (
  n      int,
  check_ text,
  passed boolean,
  detail text
);

do $$
declare
  a    uuid := gen_random_uuid();   -- employee A
  b    uuid := gen_random_uuid();   -- employee B
  m    uuid := gen_random_uuid();   -- manager M
  dept uuid;
  uc   uuid;                        -- A's use case
  uc2  uuid;                        -- A's second use case (category checks)
  n    int;
  s    text;
  c    text;
  r    text;
begin
  -- ---------- setup (as admin) ----------
  select id into dept from public.departments order by name limit 1;

  insert into auth.users (id, email, raw_user_meta_data, aud, role)
  values
    (a, 'sectest-a-' || a || '@example.com', '{"full_name":"Test A","role":"manager"}', 'authenticated', 'authenticated'),
    (b, 'sectest-b-' || b || '@example.com', '{"full_name":"Test B"}', 'authenticated', 'authenticated'),
    (m, 'sectest-m-' || m || '@example.com', '{"full_name":"Test M"}', 'authenticated', 'authenticated');

  update public.profiles set role = 'manager' where id = m;   -- like doing it in the dashboard

  -- 1. sign-up always gives role employee, even if the browser asks for manager
  select role into s from public.profiles where id = a;
  insert into security_test_results values
    (1, 'New sign-up gets role employee (even when asking for manager)', s = 'employee', s);

  -- 2. employee creates a use case: status forced to Idea, comment cleared
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    insert into public.use_cases (user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment)
    values (a, 'Security test', 'Testing the rules', 'Claude', dept, 2, 'In use', 'self-approved')
    returning id, status, manager_comment into uc, s, c;
    reset role;
    r := 'status=' || s || ', comment=' || coalesce(c, 'null');
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (2, 'Employee creates use case -> status Idea, no comment', r = 'status=Idea, comment=null', r);

  -- 3. employee B cannot read A's use case
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    set local role authenticated;
    select count(*) into n from public.use_cases where id = uc;
    reset role;
    r := n || ' row(s) visible';
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (3, 'Employee B cannot read A''s use case', r = '0 row(s) visible', r);

  -- 4. employee B cannot edit A's use case
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    set local role authenticated;
    update public.use_cases set title = 'hacked' where id = uc;
    get diagnostics n = row_count;
    reset role;
    r := n || ' row(s) changed';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (4, 'Employee B cannot edit A''s use case', r not like '1 row%', r);

  -- 5. employee B cannot delete A's use case
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    set local role authenticated;
    delete from public.use_cases where id = uc;
    get diagnostics n = row_count;
    reset role;
    r := n || ' row(s) deleted';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (5, 'Employee B cannot delete A''s use case', r not like '1 row%', r);

  -- 6. employee A cannot change the status of their own use case
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    update public.use_cases set status = 'In use' where id = uc;
    reset role;
    r := 'allowed';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (6, 'Employee cannot change own status', r like 'blocked%', r);

  -- 7. employee A cannot write a manager comment
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    update public.use_cases set manager_comment = 'great job, me' where id = uc;
    reset role;
    r := 'allowed';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (7, 'Employee cannot write manager comment', r like 'blocked%', r);

  -- 8. employee A can edit their own title and hours
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    update public.use_cases set title = 'Security test (edited)', hours_saved_per_week = 3 where id = uc;
    get diagnostics n = row_count;
    reset role;
    r := n || ' row(s) changed';
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (8, 'Employee can edit own title and hours', r = '1 row(s) changed', r);

  -- 9. employee A cannot make themselves a manager
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    update public.profiles set role = 'manager' where id = a;
    reset role;
    r := 'allowed';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  select role into s from public.profiles where id = a;
  insert into security_test_results values
    (9, 'Employee cannot change own role', r like 'blocked%' and s = 'employee', r);

  -- 10. employee A cannot create a use case in B's name
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    insert into public.use_cases (user_id, title, problem, ai_tool, department_id)
    values (b, 'Fake', 'Fake', 'Other', dept);
    reset role;
    r := 'allowed';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (10, 'Employee cannot create a use case as someone else', r like 'blocked%', r);

  -- 11. manager can read A's use case
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', m, 'role', 'authenticated')::text, true);
    set local role authenticated;
    select count(*) into n from public.use_cases where id = uc;
    reset role;
    r := n || ' row(s) visible';
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (11, 'Manager can read every use case', r = '1 row(s) visible', r);

  -- 12. manager can change status and add a comment
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', m, 'role', 'authenticated')::text, true);
    set local role authenticated;
    update public.use_cases set status = 'In use', manager_comment = 'Approved' where id = uc;
    get diagnostics n = row_count;
    reset role;
    r := n || ' row(s) changed';
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (12, 'Manager can change status and comment', r = '1 row(s) changed', r);

  -- 13. manager cannot rewrite an employee's title
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', m, 'role', 'authenticated')::text, true);
    set local role authenticated;
    update public.use_cases set title = 'Changed by manager' where id = uc;
    reset role;
    r := 'allowed';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (13, 'Manager cannot edit an employee''s title', r like 'blocked%', r);

  -- 14. employee A sees the new status and comment
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    select status, manager_comment into s, c from public.use_cases where id = uc;
    reset role;
    r := 'status=' || coalesce(s, 'null') || ', comment=' || coalesce(c, 'null');
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (14, 'Employee sees status and comment set by manager', r = 'status=In use, comment=Approved', r);

  -- 15. logged-in users can read departments
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    set local role authenticated;
    select count(*) into n from public.departments;
    reset role;
    r := n || ' department(s)';
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (15, 'Logged-in user can read departments', r not like 'error%' and r <> '0 department(s)', r);

  -- 16. not-logged-in visitors read nothing
  begin
    perform set_config('request.jwt.claims', '', true);
    set local role anon;
    select count(*) into n from public.use_cases;
    reset role;
    r := n || ' row(s) visible';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (16, 'Not-logged-in visitor cannot read use cases', r like 'blocked%' or r = '0 row(s) visible', r);

  -- 17. employee A can delete their own use case
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    delete from public.use_cases where id = uc;
    get diagnostics n = row_count;
    reset role;
    r := n || ' row(s) deleted';
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (17, 'Employee can delete own use case', r = '1 row(s) deleted', r);

  -- 18. keep-alive ping works for logged-out visitors but exposes nothing
  begin
    perform set_config('request.jwt.claims', '', true);
    set local role anon;
    select public.keepalive() into r;
    reset role;
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (18, 'Keep-alive ping works when logged out and returns only ''ok''', r = 'ok', r);

  -- 19. ... and anon still can't read profiles
  begin
    perform set_config('request.jwt.claims', '', true);
    set local role anon;
    select count(*) into n from public.profiles;
    reset role;
    r := n || ' row(s) visible';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (19, 'Not-logged-in visitor cannot read profiles', r like 'blocked%' or r = '0 row(s) visible', r);

  -- 20. employee cannot set a category when creating (only the AI may)
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    insert into public.use_cases (user_id, title, problem, ai_tool, department_id, hours_saved_per_week, category)
    values (a, 'Category test', 'Testing the rules', 'Claude', dept, 1, 'Coding')
    returning id, category into uc2, c;
    reset role;
    r := 'category=' || coalesce(c, 'null');
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (20, 'Employee creates use case with a category -> category cleared', r = 'category=null', r);

  -- 21. employee cannot change the category of their own use case
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    update public.use_cases set category = 'Coding' where id = uc2;
    get diagnostics n = row_count;
    reset role;
    r := n || ' row(s) changed';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (21, 'Employee cannot change the category of own use case', r like 'blocked%', r);

  -- 22. a manager cannot change the category by hand either
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', m, 'role', 'authenticated')::text, true);
    set local role authenticated;
    update public.use_cases set category = 'Writing' where id = uc2;
    get diagnostics n = row_count;
    reset role;
    r := n || ' row(s) changed';
  exception when others then r := 'blocked: ' || sqlerrm;
  end;
  insert into security_test_results values
    (22, 'Manager cannot change the category by hand', r like 'blocked%', r);

  -- 23. the server side (no logged-in user, like the Edge Function) can set it
  begin
    perform set_config('request.jwt.claims', '', true);
    update public.use_cases set category = 'Coding' where id = uc2
    returning category into c;
    r := 'category=' || coalesce(c, 'null');
  exception when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (23, 'Server-side AI function can set the category', r = 'category=Coding', r);

  -- 24. only the 7 allowed categories are accepted
  begin
    update public.use_cases set category = 'Made up' where id = uc2;
    r := 'accepted';
  exception when check_violation then r := 'rejected';
            when others then r := 'error: ' || sqlerrm;
  end;
  insert into security_test_results values
    (24, 'Category accepts only the 7 allowed values', r = 'rejected', r);

  -- ---------- cleanup ----------
  perform set_config('request.jwt.claims', '', true);
  delete from auth.users where id in (a, b, m);   -- cascades to profiles and use_cases
end;
$$;

select n, check_ as "check", passed, detail
from security_test_results
order by n;
