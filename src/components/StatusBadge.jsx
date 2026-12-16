const STYLES = {
  Idea: 'bg-slate-100 text-slate-700',
  Testing: 'bg-sky-100 text-sky-800',
  'In use': 'bg-emerald-100 text-emerald-800',
  Rejected: 'bg-rose-100 text-rose-800',
}

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
        STYLES[status] ?? STYLES.Idea
      }`}
    >
      {status}
    </span>
  )
}
