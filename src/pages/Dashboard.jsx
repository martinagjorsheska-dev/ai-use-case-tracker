import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { AI_TOOLS, CATEGORIES, STATUSES } from '../lib/constants'
import { useDepartments } from '../lib/departments'
import {
  categoryUsage,
  countByStatus,
  hoursByDepartment,
  hoursByTool,
  toolUsage,
  totalInUseHours,
} from '../lib/dashboardStats'
import DashboardCard, { BarList, SegmentedBar, StatTile } from '../components/DashboardCard'
import { STATUS_COLORS } from '../components/StatusBadge'
import { CheckCircleIcon, ClockIcon, LayersIcon, LightbulbIcon } from '../components/Icons'
import Spinner from '../components/Spinner'
import { ErrorMessage } from '../components/AuthCard'

// Manager page. One query of all use cases (RLS returns all rows only to
// managers); every card is computed from it in src/lib/dashboardStats.js.
// To add a card, follow .claude/skills/new-dashboard-card/SKILL.md.
export default function Dashboard() {
  const { departments, error: departmentsError, loading: departmentsLoading } = useDepartments()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [categorising, setCategorising] = useState(false)
  const [categoriseMessage, setCategoriseMessage] = useState('')

  function loadUseCases() {
    return supabase
      .from('use_cases')
      .select('id, status, ai_tool, category, hours_saved_per_week, department_id')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setUseCases(data)
        setLoading(false)
      })
  }

  useEffect(() => {
    loadUseCases()
  }, [])

  // Managers only (checked again inside the Edge Function): let AI categorise
  // every use case that has no category yet, e.g. older ones or failed runs.
  async function categoriseMissing() {
    setCategorising(true)
    setCategoriseMessage('')
    const { data, error } = await supabase.functions.invoke('categorize-use-case', {
      body: { missing: true },
    })
    setCategorising(false)
    if (error) {
      setCategoriseMessage(`AI categorisation failed: ${error.message}`)
      return
    }
    const done = data.updated.length
    setCategoriseMessage(
      `✓ Categorised ${done} use case${done === 1 ? '' : 's'}` +
        (data.failed.length ? `, ${data.failed.length} failed (try again).` : '.')
    )
    loadUseCases()
  }

  if (loading || departmentsLoading) return <Spinner />

  const statusRows = countByStatus(useCases, STATUSES)
  const countOf = (status) => statusRows.find((r) => r.label === status)?.value ?? 0
  const inUseCount = countOf('In use')
  const toReview = countOf('Idea') + countOf('Testing')
  const uncategorised = useCases.filter((u) => !u.category).length

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
      <p className="mt-1.5 text-slate-500">
        Hours saved by AI across the company, from {useCases.length} use case
        {useCases.length === 1 ? '' : 's'}.
      </p>

      {(error || departmentsError) && (
        <div className="mt-6">
          <ErrorMessage>{error || departmentsError}</ErrorMessage>
        </div>
      )}

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Total hours saved per week"
          value={totalInUseHours(useCases)}
          unit="h/week"
          hint="In use only"
          icon={ClockIcon}
          accent="indigo"
        />
        <StatTile
          label="In use"
          value={inUseCount}
          hint={`use case${inUseCount === 1 ? '' : 's'} saving time today`}
          icon={CheckCircleIcon}
          accent="emerald"
        />
        <StatTile
          label="In the pipeline"
          value={toReview}
          hint="Idea or Testing"
          icon={LightbulbIcon}
          accent="blue"
        />
        <StatTile label="All use cases" value={useCases.length} hint="every status" icon={LayersIcon} />
      </div>

      <DashboardCard className="mt-4" title="Use cases per status" subtitle="All use cases">
        <SegmentedBar rows={statusRows.map((r) => ({ ...r, color: STATUS_COLORS[r.label] }))} />
      </DashboardCard>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DashboardCard title="Hours saved per week by department" subtitle="In use only">
          <BarList rows={hoursByDepartment(useCases, departments)} unit="h" />
        </DashboardCard>

        <DashboardCard title="Most used AI tools" subtitle="Number of use cases per tool, all statuses">
          <BarList rows={toolUsage(useCases, AI_TOOLS)} />
        </DashboardCard>

        <DashboardCard title="Hours saved per week by AI tool" subtitle="In use only">
          <BarList rows={hoursByTool(useCases, AI_TOOLS)} unit="h" />
        </DashboardCard>
      </div>

      <DashboardCard
        className="mt-4"
        title="What AI is used for"
        subtitle="Use cases per category, all statuses. Categories are chosen by Claude when a use case is saved."
      >
        <BarList rows={categoryUsage(useCases, CATEGORIES)} />
        {(uncategorised > 0 || categoriseMessage) && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 text-sm">
            {uncategorised > 0 && (
              <>
                <span className="text-slate-500">
                  {uncategorised} use case{uncategorised === 1 ? ' has' : 's have'} no category yet.
                </span>
                <button
                  type="button"
                  onClick={categoriseMissing}
                  disabled={categorising}
                  className="btn-secondary px-3 py-1.5 text-sm"
                >
                  {categorising ? 'Categorising with AI…' : '✦ Categorise with AI'}
                </button>
              </>
            )}
            {categoriseMessage && (
              <span role="status" className="text-slate-600">
                {categoriseMessage}
              </span>
            )}
          </div>
        )}
      </DashboardCard>
    </div>
  )
}
