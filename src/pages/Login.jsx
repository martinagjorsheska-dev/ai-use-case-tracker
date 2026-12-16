import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { DEMO_MANAGER } from '../lib/constants'
import AuthCard, { ErrorMessage, Field, SubmitButton } from '../components/AuthCard'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate(location.state?.from ?? '/', { replace: true })
  }

  return (
    <AuthCard title="Welcome back" subtitle="Log in to track how AI saves time at work.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Password"
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <ErrorMessage>{error}</ErrorMessage>
        <SubmitButton busy={busy}>Log in</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        No account yet?{' '}
        <Link to="/signup" className="font-semibold text-indigo-600 hover:text-indigo-800">
          Sign up
        </Link>
      </p>

      {DEMO_MANAGER.email && (
        <div className="mt-8 rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-4 text-sm text-amber-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">Demo manager account</p>
              <p className="mt-0.5 text-xs text-amber-800">Try the Review page and the Dashboard.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEmail(DEMO_MANAGER.email)
                setPassword(DEMO_MANAGER.password)
              }}
              className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 shadow-sm ring-1 ring-amber-200 transition hover:bg-amber-100"
            >
              Fill in for me
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            <dt className="text-amber-700">Email</dt>
            <dd className="font-mono">{DEMO_MANAGER.email}</dd>
            <dt className="text-amber-700">Password</dt>
            <dd className="font-mono">{DEMO_MANAGER.password}</dd>
          </dl>
        </div>
      )}
    </AuthCard>
  )
}
