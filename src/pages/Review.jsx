import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { STATUSES } from '../lib/constants'
import { useDepartments } from '../lib/departments'
import StatusBadge from '../components/StatusBadge'
import Spinner from '../components/Spinner'
import { ErrorMessage } from '../components/AuthCard'

const selectClass =
  'rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'

// Manager page: every use case from every employee. RLS returns all rows only
// to managers; the database trigger lets them change only status and comment.
export default function Review() {
  const { departments } = useDepartments()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')

  useEffect(() => {
    supabase
      .from('use_cases')
      .select(
        'id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, created_at, department_id, departments(name), profiles(full_name)'
      )
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setUseCases(data)
        setLoading(false)
      })
  }, [])

  const visible = useMemo(
    () =>
      useCases.filter(
        (u) =>
          (!statusFilter || u.status === statusFilter) &&
          (!departmentFilter || u.department_id === departmentFilter)
      ),
    [useCases, statusFilter, departmentFilter]
  )

  function handleSaved(updated) {
    setUseCases((list) => list.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)))
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">Review use cases</h1>
      <p className="mt-1 text-sm text-slate-500">All use cases from all employees, newest first.</p>

      <div className="mt-6 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="statusFilter" className="block text-xs font-medium uppercase tracking-wide text-slate-500">
            Status
          </label>
          <select
            id="statusFilter"
            className={`${selectClass} mt-1`}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="departmentFilter" className="block text-xs font-medium uppercase tracking-wide text-slate-500">
            Department
          </label>
          <select
            id="departmentFilter"
            className={`${selectClass} mt-1`}
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        {(statusFilter || departmentFilter) && (
          <button
            onClick={() => {
              setStatusFilter('')
              setDepartmentFilter('')
            }}
            className="pb-2 text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            Clear filters
          </button>
        )}
        <p className="ml-auto pb-2 text-sm text-slate-500">
          {visible.length} of {useCases.length} use case{useCases.length === 1 ? '' : 's'}
        </p>
      </div>

      <div className="mt-4">
        <ErrorMessage>{error}</ErrorMessage>
      </div>

      {loading ? (
        <Spinner />
      ) : visible.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
          {useCases.length === 0 ? 'No use cases yet.' : 'No use cases match these filters.'}
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {visible.map((u) => (
            <ReviewCard key={u.id} useCase={u} onSaved={handleSaved} />
          ))}
        </ul>
      )}
    </div>
  )
}

function ReviewCard({ useCase, onSaved }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const dirty = status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  async function handleSave() {
    setBusy(true)
    setError('')
    setSaved(false)
    const changes = { status, manager_comment: comment.trim() || null }
    const { error } = await supabase.from('use_cases').update(changes).eq('id', useCase.id)
    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    onSaved({ id: useCase.id, ...changes })
    setComment(changes.manager_comment ?? '')
    setSaved(true)
  }

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold text-slate-900">{useCase.title}</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {useCase.profiles?.full_name ?? 'Unknown author'} · {useCase.departments?.name ?? '—'} ·{' '}
            {useCase.ai_tool} · {Number(useCase.hours_saved_per_week)} h/week
          </p>
        </div>
        <StatusBadge status={useCase.status} />
      </div>

      <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{useCase.problem}</p>

      <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
        <div>
          <label htmlFor={`status-${useCase.id}`} className="block text-xs font-medium text-slate-500">
            Status
          </label>
          <select
            id={`status-${useCase.id}`}
            className={`${selectClass} mt-1 w-full`}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setSaved(false)
            }}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`comment-${useCase.id}`} className="block text-xs font-medium text-slate-500">
            Manager comment
          </label>
          <input
            id={`comment-${useCase.id}`}
            className={`${selectClass} mt-1 w-full`}
            placeholder="Short comment for the employee (optional)"
            maxLength={500}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value)
              setSaved(false)
            }}
          />
        </div>
        <button
          onClick={handleSave}
          disabled={!dirty || busy}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
      {saved && !dirty && <p className="mt-2 text-sm text-emerald-700">Saved.</p>}
      {error && (
        <div className="mt-2">
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}
    </li>
  )
}
