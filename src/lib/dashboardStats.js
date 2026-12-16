// Pure functions behind the manager Dashboard cards. Each takes the list of
// use cases loaded by src/pages/Dashboard.jsx. See .claude/skills/new-dashboard-card.

const IN_USE = 'In use'

export function roundHours(n) {
  return Math.round(n * 10) / 10
}

function isInUse(u) {
  return u.status === IN_USE
}

// Total hours/week saved, counting only use cases that are In use.
export function totalInUseHours(useCases) {
  return roundHours(
    useCases.filter(isInUse).reduce((sum, u) => sum + Number(u.hours_saved_per_week), 0)
  )
}

// Number of use cases per status, in the fixed STATUSES order.
export function countByStatus(useCases, statuses) {
  return statuses.map((status) => ({
    label: status,
    value: useCases.filter((u) => u.status === status).length,
  }))
}

// Hours/week per department (In use only), every department listed, highest first.
export function hoursByDepartment(useCases, departments) {
  return departments
    .map((d) => ({
      label: d.name,
      value: roundHours(
        useCases
          .filter((u) => isInUse(u) && u.department_id === d.id)
          .reduce((sum, u) => sum + Number(u.hours_saved_per_week), 0)
      ),
    }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
}

// Number of use cases per AI tool (all statuses), most used first.
export function toolUsage(useCases, tools) {
  return tools
    .map((tool) => ({
      label: tool,
      value: useCases.filter((u) => u.ai_tool === tool).length,
    }))
    .sort((a, b) => b.value - a.value || tools.indexOf(a.label) - tools.indexOf(b.label))
}

// Hours/week per AI tool (In use only), every tool listed, highest first.
export function hoursByTool(useCases, tools) {
  return tools
    .map((tool) => ({
      label: tool,
      value: roundHours(
        useCases
          .filter((u) => isInUse(u) && u.ai_tool === tool)
          .reduce((sum, u) => sum + Number(u.hours_saved_per_week), 0)
      ),
    }))
    .sort((a, b) => b.value - a.value || tools.indexOf(a.label) - tools.indexOf(b.label))
}

// Number of use cases per AI-assigned category (all statuses), most common first.
// Use cases the AI hasn't categorised yet (category null) are not counted here.
export function categoryUsage(useCases, categories) {
  return categories
    .map((category) => ({
      label: category,
      value: useCases.filter((u) => u.category === category).length,
    }))
    .sort((a, b) => b.value - a.value || categories.indexOf(a.label) - categories.indexOf(b.label))
}
