// Single source for the fixed lists. They must match the CHECK constraints in
// supabase/migrations/0001_schema.sql.
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

export const GITHUB_REPO_URL = 'https://github.com/martinagjorsheska-dev/ai-use-case-tracker'

// Shown on the login page so the grader can test the manager role.
// Fill in once the demo manager account exists (spec step 6).
export const DEMO_MANAGER = {
  email: '',
  password: '',
}
