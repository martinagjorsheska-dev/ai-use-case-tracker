// Building blocks for the manager Dashboard. See .claude/skills/new-dashboard-card.

export default function DashboardCard({ title, subtitle, children, className = '' }) {
  return (
    <section className={`card p-6 ${className}`}>
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

export function BigNumber({ value, unit }) {
  return (
    <p className="text-4xl font-semibold tracking-tight tabular-nums text-slate-900">
      {value}
      {unit && <span className="ml-1 text-base font-normal text-slate-500">{unit}</span>}
    </p>
  )
}

// Headline number with an icon, for the row of tiles at the top of the Dashboard.
// accent: 'indigo' | 'emerald' | 'blue' | 'slate'
const ACCENTS = {
  indigo: 'from-indigo-500 to-violet-600 text-white shadow-indigo-500/30',
  emerald: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100',
  blue: 'bg-blue-50 text-blue-600 ring-1 ring-blue-100',
  slate: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
}

export function StatTile({ label, value, unit, hint, icon: Icon, accent = 'slate' }) {
  const highlighted = accent === 'indigo'
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {Icon && (
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              highlighted ? `bg-gradient-to-br shadow-md ${ACCENTS.indigo}` : ACCENTS[accent]
            }`}
          >
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-slate-500">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

// Horizontal bars, scaled to the largest value. rows: [{ label, value }]
// One series, so one hue; the value is always written next to the label.
export function BarList({ rows, unit = '' }) {
  const max = Math.max(...rows.map((r) => r.value), 0)
  return (
    <ul className="space-y-3.5">
      {rows.map((r) => {
        const text = `${r.value}${unit ? ` ${unit}` : ''}`
        return (
          <li key={r.label} className="group" title={`${r.label}: ${text}`}>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 group-hover:text-slate-900">{r.label}</span>
              <span className="font-semibold tabular-nums text-slate-900">{text}</span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all group-hover:from-indigo-600 group-hover:to-violet-600"
                style={{ width: max > 0 ? `${(r.value / max) * 100}%` : '0%' }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

// Part-to-whole: one bar split into coloured segments, with a labelled legend
// (label + count + share), so colour is never the only way to read it.
// rows: [{ label, value, color }]
export function SegmentedBar({ rows }) {
  const total = rows.reduce((sum, r) => sum + r.value, 0)
  const pct = (v) => (total > 0 ? Math.round((v / total) * 100) : 0)
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100">
        {rows
          .filter((r) => r.value > 0)
          .map((r) => (
            <div
              key={r.label}
              title={`${r.label}: ${r.value} (${pct(r.value)}%)`}
              className="h-full transition-opacity first:rounded-l-full last:rounded-r-full hover:opacity-80"
              style={{ width: `${(r.value / total) * 100}%`, backgroundColor: r.color }}
            />
          ))}
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {rows.map((r) => (
          <li key={r.label} className="rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-inset ring-slate-100">
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
              {r.label}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
              {r.value}
              <span className="ml-1.5 text-xs font-normal text-slate-500">{pct(r.value)}%</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
