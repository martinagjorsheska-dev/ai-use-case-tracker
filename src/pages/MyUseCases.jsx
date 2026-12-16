import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import StatusBadge, { CategoryBadge, ToolBadge } from '../components/StatusBadge'
import { totalInUseHours } from '../lib/dashboardStats'
import { ChatIcon, LightbulbIcon, PencilIcon, PlusIcon, TrashIcon } from '../components/Icons'
import Spinner from '../components/Spinner'
import { ErrorMessage } from '../components/AuthCard'

export default function MyUseCases() {
  const { user } = useAuth()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // Filter by user_id so managers also see only their own here (RLS would
    // otherwise return everything to a manager).
    supabase
      .from('use_cases')
      .select('id, title, ai_tool, category, hours_saved_per_week, status, manager_comment, departments(name)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setUseCases(data)
        setLoading(false)
      })
  }, [user.id])

  async function handleDelete(useCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return
    setError('')
    const { error } = await supabase.from('use_cases').delete().eq('id', useCase.id)
    if (error) {
      setError(error.message)
      return
    }
    setUseCases((list) => list.filter((u) => u.id !== useCase.id))
  }

  const inUse = useCases.filter((u) => u.status === 'In use').length

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">My use cases</h1>
          <p className="mt-1.5 text-slate-500">How you use AI at work, newest first.</p>
        </div>
        <Link to="/use-cases/new" className="btn-primary">
          <PlusIcon className="h-4 w-4" />
          New use case
        </Link>
      </div>

      {!loading && useCases.length > 0 && (
        <dl className="mt-6 grid grid-cols-3 gap-3 sm:max-w-xl">
          {[
            ['Logged', useCases.length],
            ['In use', inUse],
            ['Hours saved / week', `${totalInUseHours(useCases)} h`],
          ].map(([label, value]) => (
            <div key={label} className="card px-4 py-3">
              <dt className="text-xs font-medium text-slate-500">{label}</dt>
              <dd className="mt-0.5 text-xl font-semibold tabular-nums text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-6">
        <ErrorMessage>{error}</ErrorMessage>
      </div>

      {loading ? (
        <Spinner />
      ) : useCases.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-100 text-indigo-600 ring-1 ring-indigo-100">
            <LightbulbIcon className="h-7 w-7" />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-slate-900">No use cases yet</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Using ChatGPT for emails or Copilot for spreadsheets? Log it, and your manager can see
            how much time it saves.
          </p>
          <Link to="/use-cases/new" className="btn-primary mt-6">
            <PlusIcon className="h-4 w-4" />
            Add your first use case
          </Link>
        </div>
      ) : (
        <div className="card mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Use case</th>
                <th className="px-5 py-3.5 font-medium">AI tool</th>
                <th className="px-5 py-3.5 text-right font-medium">Hours / week</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {useCases.map((u) => (
                <tr key={u.id} className="align-top transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">{u.title}</p>
                    {u.departments?.name && <p className="mt-0.5 text-xs text-slate-500">{u.departments.name}</p>}
                    {u.manager_comment && (
                      <p className="mt-2.5 flex max-w-md items-start gap-2 rounded-lg bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900 ring-1 ring-inset ring-indigo-100">
                        <ChatIcon className="mt-px h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        <span>
                          <span className="font-semibold">Manager:</span> {u.manager_comment}
                        </span>
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col items-start gap-1.5">
                      <ToolBadge tool={u.ai_tool} />
                      <CategoryBadge category={u.category} />
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right font-medium tabular-nums text-slate-900">
                    {Number(u.hours_saved_per_week)} h
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <div className="inline-flex gap-1">
                      <Link
                        to={`/use-cases/${u.id}/edit`}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <PencilIcon className="h-4 w-4" />
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDelete(u)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-700"
                      >
                        <TrashIcon className="h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
