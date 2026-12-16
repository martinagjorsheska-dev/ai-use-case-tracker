# AI Use-Case Tracker

Web app where employees log how they use AI at work and a manager reviews them.
The dashboard shows hours per week saved by AI, by tool and by department.

Course project for the AI Implementers Academy. Graded pass/fail on the live Netlify URL,
so **main must always be deployable**.

## Stack

- Vite + React (JavaScript, no TypeScript) + react-router-dom
- Tailwind CSS for styling
- Supabase (Postgres, Auth with email + password, Row Level Security) via `@supabase/supabase-js`
- Hosting: Netlify, auto-deploys from `main` on GitHub
- Everything on free tiers

## Folder structure

```
.
├── CLAUDE.md
├── README.md             # what the app does, live link, demo login, security, setup
├── docs/screenshots/       # images used in the README
├── .env.example            # variable names only, no values
├── .github/workflows/
│   ├── ci.yml              # tests + build on every PR and push to main
│   └── keep-alive.yml      # pings Supabase every 3 days so it never pauses
├── .claude/skills/         # custom Claude Code skills (<name>/SKILL.md)
│   └── new-dashboard-card/ # how to add a card to the manager Dashboard
├── public/_redirects       # "/* /index.html 200" so client routes don't 404 on refresh
├── public/favicon.svg
├── supabase/
│   ├── migrations/         # all SQL, numbered and run in order
│   │   ├── 0001_schema.sql     # tables, checks, updated_at trigger, departments
│   │   ├── 0002_security.sql   # is_manager(), sign-up + review-field triggers, RLS, grants
│   │   ├── 0003_keepalive.sql  # keepalive() ping for anon (returns 'ok', reads nothing)
│   │   └── 0004_category.sql   # use_cases.category (set by AI only) + updated trigger
│   ├── functions/
│   │   └── categorize-use-case/index.ts  # Edge Function: Claude picks the category
│   ├── tests/
│   │   └── security_checks.sql # run in SQL editor: every row must show passed = true
│   └── seed.sql            # 6 sample employees (no password) + 12 use cases, re-runnable
└── src/
    ├── main.jsx            # app entry, router
    ├── lib/supabase.js     # the single Supabase client
    ├── lib/constants.js    # AI_TOOLS, STATUSES (single source for dropdowns)
    ├── lib/departments.js  # useDepartments() hook, loads departments from the DB
    ├── lib/dashboardStats.js # pure functions behind each Dashboard card
    ├── lib/*.test.js       # Vitest unit tests (dashboard maths, constants vs DB checks)
    ├── context/            # AuthContext (session + profile incl. role)
    ├── components/         # Layout (nav + Footer), ProtectedRoute (+ PublicOnlyRoute,
    │                       #   managerOnly option), AuthCard form helpers (+ PasswordField), Spinner, StatusBadge,
    │                       #   DashboardCard (+ BigNumber, StatTile, BarList, SegmentedBar),
    │                       #   Icons (icons, Logo, Avatar); StatusBadge (+ STATUS_COLORS, ToolBadge)
    └── pages/              # Login (shows DEMO_MANAGER), Signup, MyUseCases,
                            #   UseCaseForm (new + edit), Review + Dashboard (managers), NotFound
```

Update this tree when it changes.

## Database (Supabase)

Table and column names are fixed by the spec. Do not rename them; adding columns is allowed.

- `departments` (id uuid pk, name text)
- `profiles` (id uuid pk → auth.users, full_name text, department_id uuid → departments,
  role text `employee` | `manager` default `employee`, created_at timestamptz default now())
- `use_cases` (id uuid pk, user_id uuid → profiles, title text not null, problem text not null,
  ai_tool text, department_id uuid → departments, hours_saved_per_week numeric >= 0,
  status text default `Idea`, manager_comment text, created_at timestamptz default now(),
  updated_at timestamptz updated on every change,
  category text, added in 0004: set only by the Edge Function, null = not categorised yet)

Allowed values:
- `ai_tool`: ChatGPT, Claude, Copilot, Gemini, Other
- `status`: Idea, Testing, In use, Rejected
- `category`: Writing, Analysis, Customer support, Coding, Research, Automation, Other

## Security rules (enforced in the database, never only in the UI)

- RLS enabled on every table
- Employees: select/insert/update/delete only their own `use_cases`
- Employees cannot change `status` or `manager_comment`, even on their own rows
  (RLS is per row, so this is enforced with a trigger / database function)
- Managers: select all `use_cases`; may update `status` and `manager_comment`
- Users cannot change their own `role`; new profiles always get `employee`
  (profile is created by a trigger on `auth.users`; role is never taken from client input)
- All logged-in users can read `departments`
- Manager role is set by hand in the Supabase dashboard only
- `category` is set only by the `categorize-use-case` Edge Function (service-role key, server
  side). The review-field trigger blocks every logged-in user, managers included, from setting it
- `ANTHROPIC_API_KEY` is a Supabase Edge Function secret only; never in the repo, frontend or Netlify
- Frontend uses only the anon/publishable key. The `service_role` key never goes into
  frontend code, the repo, or Netlify

## Commands

```bash
npm install          # install dependencies
npm run dev          # local dev server (http://localhost:5173)
npm run build        # production build into dist/
npm test             # unit tests (Vitest): dashboard maths, constants match DB checks
npm run preview      # serve the production build locally
```

Env vars (in `.env` locally, in Netlify site settings for production):
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

Edge Function (AI categorisation; Supabase CLI via npx, no Docker needed):
`npx supabase functions deploy categorize-use-case --use-api --project-ref wajhesjzlgzdmekxkhie`.
Its secret `ANTHROPIC_API_KEY` is set in Supabase → Edge Functions → Secrets.

Sample data: after the migrations, run `supabase/seed.sql` the same way (safe to re-run;
the file ends with the command to remove it).

Migrations are run by pasting the SQL from `supabase/migrations/` into the Supabase SQL editor,
in filename order. After any security change, run `supabase/tests/security_checks.sql` the same
way; every row must show `passed = true`. Add a check there for every new rule.

GitHub CLI is installed at `~/.local/bin/gh` (not on PATH); use that path to open PRs.

## Rules for Claude Code

1. **Git workflow**: never commit directly to `main`. Each feature gets its own branch
   (`feature/auth`, `feature/use-case-form`, `feature/manager-review`, `feature/dashboard`, ...)
   and is merged through a pull request on GitHub. Commit often with messages that say what changed.
2. **Never commit secrets**. `.env` stays ignored; only `.env.example` (names, no values) is committed.
3. **Every database change goes in a new migration file** in `supabase/migrations/`
   (`NNNN_short_description.sql`). Never edit a migration that has already been run; add a new one.
4. **Security lives in the database**. When adding a feature that reads or writes data,
   check the RLS policies and triggers cover it. Hiding a button is not security.
5. **Explain before writing security SQL**: for RLS policies and the status/comment-protection
   trigger, explain the options and the plan first, then write it after the user agrees.
6. Use the shared Supabase client from `src/lib/supabase.js` and the lists in
   `src/lib/constants.js`; don't duplicate tool/status lists. Departments are loaded from the DB.
7. Keep it simple: plain React state and hooks, no extra state libraries. Charts are optional;
   cards and tables are fine.
   Styling: Tailwind utilities plus the shared classes in `src/index.css` (`btn-primary`,
   `btn-secondary`, `input`, `card`); reuse them instead of re-styling buttons and cards.
8. Before saying a feature is done, run `npm test` and `npm run build` and confirm both pass.
   CI runs the same on every PR; don't merge a PR with a red check. Put tests next to the code
   (`*.test.js`) and add one when you add logic (e.g. a new function in `dashboardStats.js`).
9. Keep this file up to date when the stack, structure, tables or commands change.
