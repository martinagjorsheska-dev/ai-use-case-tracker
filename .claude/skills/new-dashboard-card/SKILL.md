---
name: new-dashboard-card
description: Add a new card (a number or a ranked list) to the manager Dashboard of the AI Use-Case Tracker. Use when asked to add, change or remove a dashboard metric, stat, card or breakdown.
---

# New dashboard card

The manager Dashboard (`src/pages/Dashboard.jsx`) is a grid of cards. Every card is
computed in the browser from **one** query of `use_cases` that the page already runs.
Follow these steps to add a card; do not add a second query or a new table.

## 1. Decide what the card shows

Write down, in one sentence, the card's title and exactly which rows it counts.
Ask the user if it is unclear whether to count every status or only `In use`.
House rules:

- **Hours saved** (`hours_saved_per_week`) are only real for use cases with status
  `In use`. Any card that sums hours must filter on `status === 'In use'` and say
  "In use only" in its subtitle.
- **Counts** (how many use cases) include every status unless the card says otherwise.
- Use `STATUSES` and `AI_TOOLS` from `src/lib/constants.js` for fixed lists, and the
  departments from `useDepartments()` (`src/lib/departments.js`). Never hard-code them.
  Show every item of a fixed list, with 0 when it has no rows, so the card's
  shape doesn't change as data changes.

## 2. Add a pure function to `src/lib/dashboardStats.js`

- Signature: `export function myStat(useCases, ...lists)`; no React, no Supabase.
- A single number returns a number. A breakdown returns
  `[{ label, value }]` sorted the way it should be shown.
- Round hours with `roundHours()` from the same file.

## 3. Render it in `src/pages/Dashboard.jsx`

Use the components in `src/components/DashboardCard.jsx`:

```jsx
<DashboardCard title="Hours by tool" subtitle="In use only">
  <BarList rows={hoursByTool(useCases)} unit="h" />
</DashboardCard>
```

- One number: `<BigNumber value={...} unit="h/week" />` inside a card, or a headline
  `<StatTile label value unit hint icon accent />` in the row of tiles at the top
  (icons come from `src/components/Icons.jsx`).
- A breakdown: `<BarList rows={...} unit="h" />` (leave `unit` off for counts).
  One series, so one hue (the indigo gradient); never colour bars by rank.
- Part of a whole with a few fixed categories: `<SegmentedBar rows={[{ label, value, color }]} />`.
  Colours must stay fixed per category (like `STATUS_COLORS` in `StatusBadge.jsx`) and the set
  must pass the dataviz palette validator; the legend always shows label + count.
- If the select in `Dashboard.jsx` doesn't include a column you need, add it there.

## 4. Check the data is allowed

Managers already read all `use_cases` through RLS (`supabase/migrations/0002_security.sql`)
and the page is behind `<ProtectedRoute managerOnly />`. A card that only reads
`use_cases`, `departments` or `profiles.full_name` needs no SQL change. Anything else:
stop and follow the security rules in `CLAUDE.md` (new migration, explain first).

## 5. Verify

- Add a test for the new function in `src/lib/dashboardStats.test.js` (include a row that
  must be ignored, e.g. a non-In-use row for an hours card). `npm test` must pass.
- `npm run build` must succeed.
- Open `/dashboard` as a manager and check the new card against the Review page
  (filter Review the same way and add the numbers up by hand).
- Commit on the current feature branch with a message naming the card.
