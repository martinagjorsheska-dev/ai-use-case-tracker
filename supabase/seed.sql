-- Sample data: 6 sample employees and 12 use cases across all 5 departments.
-- Run in the Supabase SQL editor AFTER the migrations. Safe to run more than once
-- (fixed ids + "on conflict do nothing").
--
-- The sample employees have no password, so nobody can log in as them; they only
-- exist as authors. Their profiles are created by the on_auth_user_created trigger
-- (role employee), exactly like a real sign-up.
--
-- To remove all sample data again:
--   delete from auth.users where email like '%@sample.example.com';
--   (cascades to their profiles and use cases)

-- 1. Sample employees ---------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('5a000000-0000-4000-8000-000000000001', 'ana.petrovska@sample.example.com',   '{"full_name":"Ana Petrovska"}',   'authenticated', 'authenticated'),
  ('5a000000-0000-4000-8000-000000000002', 'marko.nikolov@sample.example.com',   '{"full_name":"Marko Nikolov"}',   'authenticated', 'authenticated'),
  ('5a000000-0000-4000-8000-000000000003', 'elena.stojanova@sample.example.com', '{"full_name":"Elena Stojanova"}', 'authenticated', 'authenticated'),
  ('5a000000-0000-4000-8000-000000000004', 'stefan.ilievski@sample.example.com', '{"full_name":"Stefan Ilievski"}', 'authenticated', 'authenticated'),
  ('5a000000-0000-4000-8000-000000000005', 'ivana.trajkovska@sample.example.com','{"full_name":"Ivana Trajkovska"}','authenticated', 'authenticated'),
  ('5a000000-0000-4000-8000-000000000006', 'darko.jovanov@sample.example.com',   '{"full_name":"Darko Jovanov"}',   'authenticated', 'authenticated')
on conflict (id) do nothing;

-- Give each sample employee a department.
update public.profiles p
set department_id = d.id
from (values
  ('5a000000-0000-4000-8000-000000000001'::uuid, 'Sales'),
  ('5a000000-0000-4000-8000-000000000002'::uuid, 'Sales'),
  ('5a000000-0000-4000-8000-000000000003'::uuid, 'Marketing'),
  ('5a000000-0000-4000-8000-000000000004'::uuid, 'Finance'),
  ('5a000000-0000-4000-8000-000000000005'::uuid, 'HR'),
  ('5a000000-0000-4000-8000-000000000006'::uuid, 'IT')
) as v(user_id, dept)
join public.departments d on d.name = v.dept
where p.id = v.user_id;

-- 2. Sample use cases ---------------------------------------------------------
-- Run as the database owner (no logged-in user), so the review-field trigger lets
-- us set status and manager_comment directly.
insert into public.use_cases
  (id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week,
   status, manager_comment, created_at)
select v.id, v.user_id, v.title, v.problem, v.ai_tool, d.id, v.hours,
       v.status, v.comment, now() - v.age
from (values
  ('5c000000-0000-4000-8000-000000000001'::uuid, '5a000000-0000-4000-8000-000000000001'::uuid, 'Sales',
   'Drafting follow-up emails after client calls',
   'Writing a personal follow-up after every call took 30+ minutes a day. I paste my call notes and get a draft to edit.',
   'ChatGPT', 3, 'In use', 'Rolled out to the whole sales team.', interval '40 days'),
  ('5c000000-0000-4000-8000-000000000002'::uuid, '5a000000-0000-4000-8000-000000000001'::uuid, 'Sales',
   'Summarising long RFP documents',
   'RFPs are 40-80 pages. A one-page summary of requirements and deadlines helps us decide quickly whether to bid.',
   'Claude', 4, 'Testing', 'Check the summaries against 3 more RFPs before we rely on them.', interval '25 days'),
  ('5c000000-0000-4000-8000-000000000003'::uuid, '5a000000-0000-4000-8000-000000000002'::uuid, 'Sales',
   'Building cold outreach lists',
   'Researching prospect companies by hand is slow; AI could collect company info and contacts.',
   'Gemini', 2, 'Rejected', 'Collecting personal contact data this way is not approved by legal.', interval '30 days'),
  ('5c000000-0000-4000-8000-000000000004'::uuid, '5a000000-0000-4000-8000-000000000003'::uuid, 'Marketing',
   'First drafts of social media posts',
   'We post 10+ times a week. AI writes first drafts from the campaign brief; we edit tone and facts.',
   'ChatGPT', 2.5, 'In use', 'Good - keep a human review on every post.', interval '35 days'),
  ('5c000000-0000-4000-8000-000000000005'::uuid, '5a000000-0000-4000-8000-000000000003'::uuid, 'Marketing',
   'Alt text for website images',
   'Hundreds of images on the website have no alt text, which hurts accessibility and SEO.',
   'Other', 1, 'Idea', null, interval '5 days'),
  ('5c000000-0000-4000-8000-000000000006'::uuid, '5a000000-0000-4000-8000-000000000004'::uuid, 'Finance',
   'Explaining spreadsheet formulas and errors',
   'Inherited Excel models are hard to follow. Copilot explains formulas and helps fix #REF and #VALUE errors.',
   'Copilot', 1.5, 'In use', 'Approved.', interval '28 days'),
  ('5c000000-0000-4000-8000-000000000007'::uuid, '5a000000-0000-4000-8000-000000000004'::uuid, 'Finance',
   'Summarising monthly expense reports',
   'Turning the monthly expense export into a short commentary for management takes half a day.',
   'Claude', 3, 'Testing', 'No customer or salary data in the prompts, please.', interval '15 days'),
  ('5c000000-0000-4000-8000-000000000008'::uuid, '5a000000-0000-4000-8000-000000000005'::uuid, 'HR',
   'Writing job descriptions',
   'Each new role needs a job ad. AI drafts it from the hiring manager''s bullet points in our house style.',
   'Claude', 2, 'In use', 'Great time saver.', interval '33 days'),
  ('5c000000-0000-4000-8000-000000000009'::uuid, '5a000000-0000-4000-8000-000000000005'::uuid, 'HR',
   'Answering common policy questions',
   'HR gets the same questions about leave and benefits every week; an assistant could answer from the handbook.',
   'ChatGPT', 4, 'Idea', null, interval '3 days'),
  ('5c000000-0000-4000-8000-000000000010'::uuid, '5a000000-0000-4000-8000-000000000006'::uuid, 'IT',
   'Writing and explaining SQL queries',
   'Report requests need ad-hoc SQL. Copilot writes the first version and explains existing queries.',
   'Copilot', 3, 'In use', 'Approved for read-only reporting databases.', interval '38 days'),
  ('5c000000-0000-4000-8000-000000000011'::uuid, '5a000000-0000-4000-8000-000000000006'::uuid, 'IT',
   'Triage of helpdesk tickets',
   'Sorting and routing 50+ tickets a day by hand. AI suggests the category and priority.',
   'Claude', 5, 'Testing', 'Measure how often the suggested category is right.', interval '12 days'),
  ('5c000000-0000-4000-8000-000000000012'::uuid, '5a000000-0000-4000-8000-000000000006'::uuid, 'IT',
   'Generating unit tests',
   'Legacy code has few tests; AI could generate a first set of tests to review.',
   'Gemini', 2, 'Idea', null, interval '1 day')
) as v(id, user_id, dept, title, problem, ai_tool, hours, status, comment, age)
join public.departments d on d.name = v.dept
on conflict (id) do nothing;

-- 3. Check: should show 12 sample use cases, 5 departments.
select count(*) as sample_use_cases,
       count(distinct department_id) as departments
from public.use_cases
where user_id::text like '5a000000-%';
