import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import AuthCard, { ErrorMessage, Field, PasswordField, SubmitButton } from '../components/AuthCard'
import { CheckCircleIcon } from '../components/Icons'

// Supabase's default minimum password length.
const MIN_PASSWORD = 6

export default function Signup() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const longEnough = password.length >= MIN_PASSWORD

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    // Only full_name is sent. The database trigger creates the profile and
    // always gives it role 'employee'.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim() } },
    })
    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    if (!data.session) {
      // Happens only if email confirmation is turned on in Supabase.
      setError('Account created. Check your email to confirm it, then log in.')
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <AuthCard title="Create your account" subtitle="Start logging how you use AI. New accounts start as employees.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Full name"
          id="fullName"
          type="text"
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Field
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordField
          label="Password"
          id="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          required
          aria-describedby="password-hint"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint={
            <p
              id="password-hint"
              className={`mt-1.5 flex items-center gap-1.5 text-xs transition-colors ${
                longEnough ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {longEnough ? (
                <CheckCircleIcon className="h-4 w-4" />
              ) : (
                <span className="inline-block h-4 w-4 rounded-full border-2 border-slate-300" />
              )}
              At least {MIN_PASSWORD} characters
              {!longEnough && password.length > 0 && ` (${MIN_PASSWORD - password.length} more)`}
            </p>
          }
        />
        <ErrorMessage>{error}</ErrorMessage>
        <SubmitButton busy={busy}>Sign up</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-800">
          Log in
        </Link>
      </p>
    </AuthCard>
  )
}
