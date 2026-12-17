// Single source for the fixed lists. They must match the CHECK constraints in
// supabase/migrations/ (0001_schema.sql, 0004_category.sql).
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

// Set by AI (Edge Function categorize-use-case), never by hand. Must match the
// CHECK constraint in supabase/migrations/0004_category.sql.
export const CATEGORIES = ['Writing', 'Analysis', 'Customer support', 'Coding', 'Research', 'Automation', 'Other']

export const GITHUB_REPO_URL = 'https://github.com/martinagjorsheska-dev/ai-use-case-tracker'

// Shown on the login page so the grader can test the manager role.
// Throwaway demo account; its role is set to 'manager' by hand in Supabase.
export const DEMO_MANAGER = {
  email: 'manager@demo.com',
  password: 'DemoManager123',
}
