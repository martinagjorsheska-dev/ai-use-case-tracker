import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { AI_TOOLS } from '../lib/constants'
import { useDepartments } from '../lib/departments'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import Spinner from '../components/Spinner'
import { ArrowLeftIcon, ChatIcon } from '../components/Icons'
import { ErrorMessage, SubmitButton } from '../components/AuthCard'

const inputClass = 'input mt-1.5'

const EMPTY = { title: '', problem: '', ai_tool: '', department_id: '', hours_saved_per_week: '' }

// Create (/use-cases/new) and edit (/use-cases/:id/edit) a use case.
// Only the employee's own fields are ever sent; status and manager_comment are
// read-only here and protected by a database trigger anyway.
export default function UseCaseForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const { departments, error: deptError } = useDepartments()

  const [form, setForm] = useState(EMPTY)
  const [review, setReview] = useState(null) // { status, manager_comment } when editing
  const [loading, setLoading] = useState(isEdit)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [busyLabel, setBusyLabel] = useState('Saving…')

  // Editing: load the use case (RLS returns nothing if it isn't yours).
  useEffect(() => {
    if (!isEdit) return
    supabase
      .from('use_cases')
      .select('title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, user_id')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else if (!data || data.user_id !== user.id) setNotFound(true)
        else {
          setForm({
            title: data.title,
            problem: data.problem,
            ai_tool: data.ai_tool,
            department_id: data.department_id,
            hours_saved_per_week: String(data.hours_saved_per_week),
          })
          setReview({ status: data.status, manager_comment: data.manager_comment })
        }
        setLoading(false)
      })
  }, [id, isEdit, user.id])

  // Creating: preselect the user's own department if they have one.
  useEffect(() => {
    if (!isEdit && profile?.department_id) {
      setForm((f) => (f.department_id ? f : { ...f, department_id: profile.department_id }))
    }
  }, [isEdit, profile?.department_id])

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const hours = Number(form.hours_saved_per_week)
    if (!form.title.trim() || !form.problem.trim()) {
      setError('Title and problem are required.')
      return
    }
    if (form.hours_saved_per_week === '' || Number.isNaN(hours) || hours < 0) {
      setError('Hours saved per week must be a number, 0 or more.')
      return
    }

    const payload = {
      title: form.title.trim(),
      problem: form.problem.trim(),
      ai_tool: form.ai_tool,
      department_id: form.department_id,
      hours_saved_per_week: hours,
    }

    setBusyLabel('Saving…')
    setBusy(true)
    const { data, error } = isEdit
      ? await supabase.from('use_cases').update(payload).eq('id', id).select('id').single()
      : await supabase.from('use_cases').insert({ ...payload, user_id: user.id }).select('id').single()

    if (error) {
      setBusy(false)
      setError(error.message)
      return
    }

    // Ask the Edge Function to (re)categorise it with AI. The use case is already
    // saved, so if this fails it just stays "Uncategorised"; a manager can retry
    // from the Dashboard.
    setBusyLabel('Categorising with AI…')
    const { error: aiError } = await supabase.functions.invoke('categorize-use-case', {
      body: { id: data.id },
    })
    if (aiError) console.warn('AI categorisation failed:', aiError.message)
    setBusy(false)
    navigate('/', { replace: true })
  }

  if (loading) return <Spinner />

  if (notFound) {
    return (
      <div className="py-20 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">Use case not found</h1>
        <p className="mt-2 text-slate-600">It doesn't exist or it isn't yours.</p>
        <Link to="/" className="mt-4 inline-block font-medium text-indigo-600 hover:text-indigo-800">
          Back to my use cases
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-indigo-700"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Back to my use cases
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">
        {isEdit ? 'Edit use case' : 'New use case'}
      </h1>
      <p className="mt-1.5 text-slate-500">
        {isEdit
          ? 'Update the details. Status and comment are set by your manager.'
          : 'Describe one way you use AI and roughly how much time it saves.'}
      </p>

      {review && (
        <div className="card mt-6 p-5 text-sm">
          <p className="flex items-center gap-2 text-slate-600">
            Status <StatusBadge status={review.status} />
            <span className="text-xs text-slate-400">set by a manager</span>
          </p>
          {review.manager_comment && (
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-indigo-50/70 px-3 py-2 text-indigo-900 ring-1 ring-inset ring-indigo-100">
              <ChatIcon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <span>
                <span className="font-semibold">Manager comment:</span> {review.manager_comment}
              </span>
            </p>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="card mt-6 space-y-6 p-6 sm:p-8"
      >
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-slate-700">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            id="title"
            required
            placeholder="e.g. Summarising meeting notes"
            className={inputClass}
            value={form.title}
            onChange={update('title')}
          />
        </div>

        <div>
          <label htmlFor="problem" className="block text-sm font-medium text-slate-700">
            Problem it solves <span className="text-red-500">*</span>
          </label>
          <textarea
            id="problem"
            required
            rows={4}
            placeholder="What took time before, and how does AI help?"
            className={inputClass}
            value={form.problem}
            onChange={update('problem')}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="ai_tool" className="block text-sm font-medium text-slate-700">
              AI tool used <span className="text-red-500">*</span>
            </label>
            <select id="ai_tool" required className={inputClass} value={form.ai_tool} onChange={update('ai_tool')}>
              <option value="" disabled>
                Choose a tool…
              </option>
              {AI_TOOLS.map((tool) => (
                <option key={tool} value={tool}>
                  {tool}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="department_id" className="block text-sm font-medium text-slate-700">
              Department <span className="text-red-500">*</span>
            </label>
            <select
              id="department_id"
              required
              className={inputClass}
              value={form.department_id}
              onChange={update('department_id')}
            >
              <option value="" disabled>
                Choose a department…
              </option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sm:w-1/2">
          <label htmlFor="hours" className="block text-sm font-medium text-slate-700">
            Hours saved per week <span className="text-red-500">*</span>
          </label>
          <input
            id="hours"
            type="number"
            min="0"
            step="0.5"
            required
            className={inputClass}
            value={form.hours_saved_per_week}
            onChange={update('hours_saved_per_week')}
          />
        </div>

        <ErrorMessage>{error || deptError}</ErrorMessage>

        <div className="flex items-center gap-3 border-t border-slate-100 pt-6">
          <div className="w-44">
            <SubmitButton busy={busy} busyLabel={busyLabel}>{isEdit ? 'Save changes' : 'Create use case'}</SubmitButton>
          </div>
          <Link to="/" className="btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}
