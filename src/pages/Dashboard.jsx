import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { AI_TOOLS, STATUSES } from '../lib/constants'
import { useDepartments } from '../lib/departments'
import {
  countByStatus,
  hoursByDepartment,
  hoursByTool,
  toolUsage,
  totalInUseHours,
} from '../lib/dashboardStats'
import DashboardCard, { BarList, BigNumber } from '../components/DashboardCard'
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

  useEffect(() => {
    supabase
      .from('use_cases')
      .select('id, status, ai_tool, hours_saved_per_week, department_id')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setUseCases(data)
        setLoading(false)
      })
  }, [])

  if (loading || departmentsLoading) return <Spinner />

  const inUseCount = useCases.filter((u) => u.status === 'In use').length

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
      <p className="mt-1 text-sm text-slate-500">
        Hours saved by AI across the company, from {useCases.length} use case
        {useCases.length === 1 ? '' : 's'}.
      </p>

      {(error || departmentsError) && (
        <div className="mt-6">
          <ErrorMessage>{error || departmentsError}</ErrorMessage>
        </div>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <DashboardCard
          title="Total hours saved per week"
          subtitle={`In use only (${inUseCount} use case${inUseCount === 1 ? '' : 's'})`}
        >
          <BigNumber value={totalInUseHours(useCases)} unit="h/week" />
        </DashboardCard>

        <DashboardCard title="Use cases per status" subtitle="All use cases">
          <BarList rows={countByStatus(useCases, STATUSES)} />
        </DashboardCard>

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
    </div>
  )
}
