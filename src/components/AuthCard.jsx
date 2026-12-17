import { useState } from 'react'
import { ChartIcon, CheckCircleIcon, EyeIcon, EyeOffIcon, Logo, ShieldIcon, SparklesIcon } from './Icons'

const HIGHLIGHTS = [
  { icon: CheckCircleIcon, text: 'Log every way you use AI at work, in under a minute' },
  { icon: ChartIcon, text: 'See hours saved per week, by tool and by department' },
  { icon: ShieldIcon, text: 'Managers review ideas; your data stays yours' },
]

// Shared frame for the login and sign-up forms: a brand panel on the left
// (hidden on small screens) and the form on the right.
export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="card mx-auto grid max-w-5xl overflow-hidden lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-10 text-white lg:block">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-violet-400/30 blur-3xl" />

        <div className="relative flex h-full flex-col">
          <div className="flex items-center gap-2.5">
            <Logo className="h-9 w-9" onDark />
            <span className="font-semibold">AI Use-Case Tracker</span>
          </div>

          <h2 className="mt-12 text-3xl font-semibold leading-tight tracking-tight">
            See how much time AI saves your team.
          </h2>
          <p className="mt-3 text-indigo-100">
            One place to collect AI ideas, test them and measure the hours they give back.
          </p>

          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-indigo-50">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="pt-1">{text}</span>
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-10">
            <div className="rounded-xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-200">Example</p>
              <p className="mt-1 text-sm">“Summarising meeting notes with Claude”</p>
              <p className="mt-2 text-2xl font-semibold">
                2 h <span className="text-sm font-normal text-indigo-200">saved every week</span>
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="p-8 sm:p-12">
        {/* Small screens: the brand panel is hidden, so show the logo and a one-line tagline. */}
        <div className="mb-8 lg:hidden">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="font-semibold text-slate-900">AI Use-Case Tracker</span>
          </div>
          <p className="mt-3 flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-50 to-violet-50 px-3 py-2 text-sm font-medium text-indigo-800 ring-1 ring-inset ring-indigo-100">
            <SparklesIcon className="h-4 w-4 shrink-0 text-indigo-500" />
            See how much time AI saves your team.
          </p>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, id, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input id={id} className="input mt-1.5" {...inputProps} />
    </div>
  )
}

// Password input with a show/hide button. Optional `hint` renders below it
// (e.g. the live length check on sign-up).
export function PasswordField({ label, id, hint, ...inputProps }) {
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input id={id} type={visible ? 'text' : 'password'} className="input pr-11" {...inputProps} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          aria-controls={id}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-400 transition hover:text-slate-700 focus-visible:text-indigo-600 focus-visible:outline-none"
        >
          {visible ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
        </button>
      </div>
      {hint}
    </div>
  )
}

export function ErrorMessage({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {children}
    </p>
  )
}

export function SubmitButton({ busy, busyLabel = 'Please wait…', children }) {
  return (
    <button type="submit" disabled={busy} className="btn-primary w-full">
      {busy ? busyLabel : children}
    </button>
  )
}
