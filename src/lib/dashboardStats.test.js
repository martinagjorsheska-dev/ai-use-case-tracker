import { describe, expect, it } from 'vitest'
import { AI_TOOLS, CATEGORIES, STATUSES } from './constants'
import {
  categoryUsage,
  countByStatus,
  hoursByDepartment,
  hoursByTool,
  roundHours,
  toolUsage,
  totalInUseHours,
} from './dashboardStats'

const departments = [
  { id: 'it', name: 'IT' },
  { id: 'sales', name: 'Sales' },
  { id: 'hr', name: 'HR' },
]

// Supabase returns numeric columns as strings, so mix both on purpose.
const useCases = [
  { status: 'In use', ai_tool: 'Claude', hours_saved_per_week: '2.5', department_id: 'it' },
  { status: 'In use', ai_tool: 'ChatGPT', hours_saved_per_week: 3, department_id: 'sales' },
  { status: 'In use', ai_tool: 'Claude', hours_saved_per_week: 1.2, department_id: 'it' },
  { status: 'Idea', ai_tool: 'Claude', hours_saved_per_week: 10, department_id: 'hr' },
  { status: 'Testing', ai_tool: 'Copilot', hours_saved_per_week: 4, department_id: 'hr' },
  { status: 'Rejected', ai_tool: 'Gemini', hours_saved_per_week: 5, department_id: 'sales' },
]

describe('totalInUseHours', () => {
  it('sums hours of In use use cases only', () => {
    expect(totalInUseHours(useCases)).toBe(6.7)
  })

  it('ignores Idea, Testing and Rejected hours', () => {
    const notInUse = useCases.filter((u) => u.status !== 'In use')
    expect(totalInUseHours(notInUse)).toBe(0)
  })

  it('is 0 with no data', () => {
    expect(totalInUseHours([])).toBe(0)
  })
})

describe('countByStatus', () => {
  it('lists every status in the fixed order, including zeros', () => {
    expect(countByStatus(useCases, STATUSES)).toEqual([
      { label: 'Idea', value: 1 },
      { label: 'Testing', value: 1 },
      { label: 'In use', value: 3 },
      { label: 'Rejected', value: 1 },
    ])
  })

  it('adds up to the number of use cases', () => {
    const total = countByStatus(useCases, STATUSES).reduce((s, r) => s + r.value, 0)
    expect(total).toBe(useCases.length)
  })
})

describe('hoursByDepartment', () => {
  it('counts In use hours only, every department listed, highest first', () => {
    expect(hoursByDepartment(useCases, departments)).toEqual([
      { label: 'IT', value: 3.7 },
      { label: 'Sales', value: 3 },
      { label: 'HR', value: 0 },
    ])
  })

  it('adds up to the total hours', () => {
    const sum = hoursByDepartment(useCases, departments).reduce((s, r) => s + r.value, 0)
    expect(roundHours(sum)).toBe(totalInUseHours(useCases))
  })
})

describe('toolUsage', () => {
  it('counts use cases per tool across all statuses, most used first', () => {
    expect(toolUsage(useCases, AI_TOOLS)).toEqual([
      { label: 'Claude', value: 3 },
      { label: 'ChatGPT', value: 1 },
      { label: 'Copilot', value: 1 },
      { label: 'Gemini', value: 1 },
      { label: 'Other', value: 0 },
    ])
  })
})

describe('hoursByTool', () => {
  it('counts In use hours only and adds up to the total', () => {
    const rows = hoursByTool(useCases, AI_TOOLS)
    expect(rows[0]).toEqual({ label: 'Claude', value: 3.7 })
    expect(rows.find((r) => r.label === 'Copilot').value).toBe(0)
    expect(roundHours(rows.reduce((s, r) => s + r.value, 0))).toBe(totalInUseHours(useCases))
  })
})

describe('roundHours', () => {
  it('rounds to one decimal and hides float noise', () => {
    expect(roundHours(0.1 + 0.2)).toBe(0.3)
    expect(roundHours(2.25)).toBe(2.3)
  })
})

describe('categoryUsage', () => {
  it('lists every category, most common first, and skips uncategorised', () => {
    const rows = categoryUsage(
      [{ category: 'Coding' }, { category: 'Writing' }, { category: 'Coding' }, { category: null }],
      CATEGORIES
    )
    expect(rows).toHaveLength(CATEGORIES.length)
    expect(rows.slice(0, 3)).toEqual([
      { label: 'Coding', value: 2 },
      { label: 'Writing', value: 1 },
      { label: 'Analysis', value: 0 },
    ])
    expect(rows.reduce((sum, r) => sum + r.value, 0)).toBe(3)
  })
})
