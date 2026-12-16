import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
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
      .select('id, title, ai_tool, hours_saved_per_week, status, manager_comment, departments(name)')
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

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">My use cases</h1>
          <p className="mt-1 text-sm text-slate-500">How you use AI at work, newest first.</p>
        </div>
        <Link
          to="/use-cases/new"
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + New use case
        </Link>
      </div>

      <div className="mt-6">
        <ErrorMessage>{error}</ErrorMessage>
      </div>

      {loading ? (
        <Spinner />
      ) : useCases.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-600">You haven't logged any use cases yet.</p>
          <Link to="/use-cases/new" className="mt-2 inline-block font-medium text-indigo-600 hover:text-indigo-800">
            Add your first one
          </Link>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">AI tool</th>
                <th className="px-4 py-3 text-right">Hours / week</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {useCases.map((u) => (
                <tr key={u.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{u.title}</p>
                    {u.departments?.name && <p className="text-xs text-slate-500">{u.departments.name}</p>}
                    {u.manager_comment && (
                      <p className="mt-2 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900">
                        <span className="font-semibold">Manager:</span> {u.manager_comment}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{u.ai_tool}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                    {Number(u.hours_saved_per_week)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      to={`/use-cases/${u.id}/edit`}
                      className="font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(u)}
                      className="ml-4 font-medium text-rose-600 hover:text-rose-800"
                    >
                      Delete
                    </button>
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
