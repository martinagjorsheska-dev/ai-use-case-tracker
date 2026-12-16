import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import AuthCard, { ErrorMessage, Field, SubmitButton } from '../components/AuthCard'

export default function Signup() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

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
        <Field
          label="Password"
          id="password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <p className="-mt-2 text-xs text-slate-500">At least 6 characters.</p>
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
