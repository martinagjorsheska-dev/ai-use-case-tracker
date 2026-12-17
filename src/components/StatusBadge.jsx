// One colour per status, used by the badge dot and the Dashboard status chart.
// Checked with the dataviz palette validator (colour-blind safe in this order).
export const STATUS_COLORS = {
  Idea: '#257de0',
  Testing: '#f2a600',
  'In use': '#00b894',
  Rejected: '#ec4647',
}

const STYLES = {
  Idea: 'bg-blue-50 text-blue-700 ring-blue-200',
  Testing: 'bg-amber-50 text-amber-800 ring-amber-200',
  'In use': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Rejected: 'bg-red-50 text-red-700 ring-red-200',
}

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        STYLES[status] ?? STYLES.Idea
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[status] }} />
      {status}
    </span>
  )
}

// Neutral chip for the AI tool name.
// The AI-assigned category; shows a muted "Uncategorised" until the AI has run.
export function CategoryBadge({ category }) {
  if (!category) {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-md border border-dashed border-slate-300 px-2 py-0.5 text-xs text-slate-400">
        Uncategorised
      </span>
    )
  }
  return (
    <span
      title="Category chosen by AI"
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700 ring-1 ring-inset ring-violet-200"
    >
      <span aria-hidden="true">✦</span>
      {category}
    </span>
  )
}

export function ToolBadge({ tool }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {tool}
    </span>
  )
}
