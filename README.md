# AI Use-Case Tracker

[![CI](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/actions/workflows/ci.yml)

Employees log how they use AI at work; a manager reviews each idea and sees how many
hours per week AI saves the company, by tool and by department.

**Live app:** https://ai-use-case-tracker-martina.netlify.app

**Demo manager** (also shown on the login page): `manager@demo.com` / `DemoManager123`.
To try the employee side, sign up with any email; confirmation is off.

Built for the AI Implementers Academy with [Claude Code](https://claude.com/claude-code).

## Features

**Employees**
- Sign up, log in, log out. Pages behind login redirect to the login page.
- *My use cases*: own use cases only, newest first, with title, AI tool, hours/week, status
  and the manager's comment
- Create, edit and delete their own use cases. New ones always start as **Idea**.

**Managers**
- *Review*: every use case with its author's name, filters by status and department,
  change the status (Idea, Testing, In use, Rejected) and write a comment
- *Dashboard*:
  - total hours saved per week (In use only)
  - use cases per status
  - hours per week by department
  - most used AI tools
  - hours per week by AI tool

## Security: enforced in the database

All rules live in Postgres (Supabase), not in the UI. Hiding a button is not security.

| Rule | How |
|---|---|
| Row Level Security on every table | `enable row level security` + policies in `0002_security.sql` |
| Employees read, create, edit and delete only their own use cases | RLS policies on `use_cases` |
| Employees can't change `status` or `manager_comment` | `protect_review_fields()` trigger. RLS is per row, so a trigger guards these columns. |
| Managers read all use cases, update only status and comment | `is_manager()` in policies; the trigger blocks other columns on others' rows |
| Nobody can choose or change their own role | Profile created by a trigger on `auth.users` with role `employee`; `role` is not updatable by users |
| Logged-out visitors can't read anything | All privileges revoked from `anon` |
| Only the publishable key is in the frontend | No `service_role` key in the code, the repo or Netlify |

`supabase/tests/security_checks.sql` tests every rule; all 17 checks pass. It covers
"an employee can't read another employee's use case" and "an employee can't change their
own status".

## Stack

Vite + React + react-router · Tailwind CSS · Supabase (Postgres, Auth, RLS) · Netlify.
Everything runs on free tiers.

## Run it locally

```bash
cp .env.example .env    # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev             # http://localhost:5173
npm test                # unit tests (Vitest)
```

Database: paste these into the Supabase SQL editor, in order:
1. `supabase/migrations/0001_schema.sql`: tables, checks, departments
2. `supabase/migrations/0002_security.sql`: triggers, RLS, grants
3. `supabase/seed.sql`: optional sample data (12 use cases, 5 departments)
4. `supabase/tests/security_checks.sql`: every row should show `passed = true`

Make a user a manager in the Supabase table editor: set `profiles.role` to `manager`.

## How it was built

- **CI**: every pull request runs the tests and a production build in GitHub Actions
  (`.github/workflows/ci.yml`). The tests check the dashboard maths (hours count only when
  *In use*) and that the dropdown lists match the database CHECK constraints.

- [`CLAUDE.md`](CLAUDE.md) was written before the first feature. It holds the stack, structure,
  tables, commands and the rules Claude Code follows. It was kept up to date as the
  project grew.
- Custom skill [`new-dashboard-card`](.claude/skills/new-dashboard-card/SKILL.md) lists the steps
  for adding a dashboard metric. It was used to add the "Hours saved per week by AI tool" card
  ([PR #7](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/pull/7)).
- One branch per feature, merged through pull requests:
  [database](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/pull/1) →
  [auth](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/pull/2) →
  [use-case form](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/pull/3) →
  [manager review](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/pull/4) →
  [dashboard](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/pull/5) →
  [sample data](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/pull/6) →
  [dashboard card via skill](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/pull/7).
  `main` auto-deploys to Netlify and was deployable at every step.
