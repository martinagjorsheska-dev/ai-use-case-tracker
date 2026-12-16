// Building blocks for the manager Dashboard. See .claude/skills/new-dashboard-card.

export default function DashboardCard({ title, subtitle, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function BigNumber({ value, unit }) {
  return (
    <p className="text-4xl font-semibold tabular-nums text-slate-900">
      {value}
      {unit && <span className="ml-1 text-base font-normal text-slate-500">{unit}</span>}
    </p>
  )
}

// Horizontal bars, scaled to the largest value. rows: [{ label, value }]
export function BarList({ rows, unit = '' }) {
  const max = Math.max(...rows.map((r) => r.value), 0)
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between text-sm">
            <span className="text-slate-700">{r.label}</span>
            <span className="font-medium tabular-nums text-slate-900">
              {r.value}
              {unit && ` ${unit}`}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-indigo-500"
              style={{ width: max > 0 ? `${(r.value / max) * 100}%` : '0%' }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
