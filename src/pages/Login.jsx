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
    <AuthCard title="Log in" subtitle="Track how AI saves time at work.">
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
        <Link to="/signup" className="font-medium text-indigo-600 hover:text-indigo-800">
          Sign up
        </Link>
      </p>

      {DEMO_MANAGER.email && (
        <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Demo manager account</p>
          <p className="mt-1">
            Email: <span className="font-mono">{DEMO_MANAGER.email}</span>
          </p>
          <p>
            Password: <span className="font-mono">{DEMO_MANAGER.password}</span>
          </p>
        </div>
      )}
    </AuthCard>
  )
}
