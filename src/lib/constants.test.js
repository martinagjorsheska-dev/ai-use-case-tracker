import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AI_TOOLS, CATEGORIES, STATUSES } from './constants'

// The dropdowns (constants.js) and the database CHECK constraints must allow
// exactly the same values. This reads every migration and finds the latest
// "column in (...)" list, so adding a tool in one place only fails the build.
const migrationsDir = new URL('../../supabase/migrations/', import.meta.url)
const sql = readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(new URL(f, migrationsDir), 'utf8'))
  .join('\n')

function allowedValues(column) {
  const matches = [...sql.matchAll(new RegExp(`${column}\\s+in\\s*\\(([^)]*)\\)`, 'g'))]
  if (matches.length === 0) throw new Error(`No CHECK list found for ${column}`)
  const list = matches.at(-1)[1]
  return [...list.matchAll(/'([^']*)'/g)].map((m) => m[1])
}

describe('constants match the database', () => {
  it('AI_TOOLS equals the ai_tool CHECK constraint', () => {
    expect(AI_TOOLS).toEqual(allowedValues('ai_tool'))
  })

  it('STATUSES equals the status CHECK constraint', () => {
    expect(STATUSES).toEqual(allowedValues('status'))
  })

  it('CATEGORIES equals the category CHECK constraint', () => {
    expect(CATEGORIES).toEqual(allowedValues('category'))
  })
})
