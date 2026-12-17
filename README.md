# AI Use-Case Tracker

[![CI](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/martinagjorsheska-dev/ai-use-case-tracker/actions/workflows/ci.yml)

Employees log how they use AI at work; a manager reviews each idea and sees how many
hours per week AI saves the company, by tool and by department.

**Live app:** https://ai-use-case-tracker-martina.netlify.app

**Demo manager** (also shown on the login page): `manager@demo.com` / `DemoManager123`.
To try the employee side, sign up with any email; confirmation is off.

Built for the AI Implementers Academy with [Claude Code](https://claude.com/claude-code).

## Screenshots

**Manager dashboard:** hours saved (In use only), use cases per status, and hours by department and by AI tool.

![Manager dashboard, including the AI category card](docs/screenshots/dashboard.jpg)

<table>
  <tr>
    <td width="62%" valign="top">
      <b>Review:</b> every use case with its author, filters, and status + comment per card.
      New ideas are marked <i>Needs review</i>.<br><br>
      <img src="docs/screenshots/review.jpg" alt="Manager review page with AI category chips">
    </td>
    <td width="38%" valign="top">
      <b>On a phone:</b> the same dashboard, fully responsive.<br><br>
      <img src="docs/screenshots/dashboard-mobile.jpg" alt="Dashboard on a phone">
    </td>
  </tr>
</table>

**Login:** the demo manager account is shown, with a one-click "Fill in for me".

![Login page](docs/screenshots/login.png)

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
  - what AI is used for (use cases per category)

**AI auto-categorisation (the spec's stretch goal)**
- When a use case is saved, a Supabase Edge Function (`categorize-use-case`) asks Claude
  to pick one category: Writing, Analysis, Customer support, Coding, Research, Automation
  or Other. Structured output limits the answer to exactly those values.
- The category shows as a ✦ chip on *My use cases* and *Review*, and in a Dashboard card.
- If the AI call fails, the use case is still saved ("Uncategorised"); managers can run
  the AI on everything uncategorised from the Dashboard.
- The Anthropic API key is a Supabase secret: it never reaches the browser, the repo or Netlify.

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
| Only the AI sets a use case's `category` | The same trigger blocks every logged-in user (employees *and* managers) from setting it (`0004_category.sql`); the Edge Function checks the caller's access with their own login, then writes with the service-role key, which exists only on Supabase's servers |

`supabase/tests/security_checks.sql` tests every rule; all 24 checks pass. It covers
"an employee can't read another employee's use case" and "an employee can't change their
own status".

## Design decisions

The choices that weren't dictated by the spec, and why.

**1. A trigger protects `status` and `manager_comment`.**
RLS decides *which rows* someone can change, not *which columns*. I considered three options:
- *Column privileges:* employees and managers share the same Postgres role (`authenticated`),
  so a column grant can't treat them differently.
- *Database functions for every change* (`approve_use_case()` and so on): safe, but every
  form would go through custom functions instead of a normal update.
- *A `BEFORE INSERT/UPDATE` trigger*, which is what I chose. The app keeps using plain
  `update()` calls, and the trigger rejects an employee changing status or comment. It also
  forces new use cases to *Idea*, stops anyone moving a use case to another author, and
  limits managers to status and comment on other people's rows.

**2. The role can never come from the browser.**
Profiles are created by a trigger on `auth.users`, which always writes `employee` and
ignores any `role` sent at sign-up. This is tested by signing up with
`{"role":"manager"}`. Logged-in users may update only `full_name` and `department_id`, so
`role` has no grant to change. Managers are promoted by hand in the Supabase dashboard.

**3. `is_manager()` is `SECURITY DEFINER`.**
The profiles policy needs to know whether you're a manager, which means reading profiles.
Without `SECURITY DEFINER` that check would trigger the same policy again and loop forever.
The function is locked down: it has an empty `search_path` and only logged-in users may
run it.

**4. Managers can't delete use cases.**
A use case is the employee's record of their work. Managers mark bad ideas *Rejected*
instead, which keeps the history and keeps the dashboard honest. Only the author can delete.

**5. Hours count only when a use case is *In use*.**
Ideas and tests are estimates. Counting them would inflate the headline number with time
that isn't saved yet. The dashboard labels every hours card "In use only" so nobody
misreads it.

**6. Sign-up asks for a name, not a department.**
Logged-out visitors can't read any table, departments included, so a department dropdown
on the sign-up page would be empty. Each *use case* has its own department, and the
dashboard groups by that. This also works when someone logs a use case for another team.

**7. Departments live in the database; tools and statuses are constants.**
Departments differ per company and can change without a deploy. Tools and statuses are
fixed by the spec and enforced by `CHECK` constraints, so they are kept in one file
(`src/lib/constants.js`) that mirrors the database.

**8. Filtering on the Review page happens in the browser.**
At this size, one query plus instant client-side filters is simpler and faster for the
manager. With thousands of rows I would move the filters into the query (`.eq()`) and add
pagination.

**9. Sample employees have no password.**
The seed creates authors through `auth.users`, so they get real `employee` profiles from
the same trigger. Nobody can log in as them, and the whole seed can be removed with one
`delete`.

### What I'd build next
- A `status_history` table, so managers and employees can see who changed what and when
- An email to the employee when their use case is reviewed
- Pagination and server-side filters once there are hundreds of use cases

## Stack

Vite + React + react-router · Tailwind CSS · Supabase (Postgres, Auth, RLS, Edge Functions) ·
Claude API (Anthropic SDK) · Netlify.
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
3. `supabase/migrations/0003_keepalive.sql`: a `keepalive()` ping used by the scheduled
   GitHub Action that stops the free project from pausing
4. `supabase/migrations/0004_category.sql`: the AI `category` column and its protection
5. `supabase/seed.sql`: optional sample data (12 use cases, 5 departments)
6. `supabase/tests/security_checks.sql`: every row should show `passed = true`

AI categorisation (optional): add `ANTHROPIC_API_KEY` under Supabase → Edge Functions →
Secrets, then deploy the function:

```bash
npx supabase login
npx supabase functions deploy categorize-use-case --use-api --project-ref <your-project-ref>
```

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
