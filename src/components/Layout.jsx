import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Footer from './Footer'
import { Avatar, Logo, LogoutIcon } from './Icons'

const linkClass = ({ isActive }) =>
  `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200'
      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
  }`

export default function Layout() {
  const { user, profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()
  const name = profile?.full_name ?? user?.email

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(99,102,241,0.12),transparent)]">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-slate-50/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-8">
            <Link to="/" className="flex items-center gap-2.5">
              <Logo />
              <span className="whitespace-nowrap text-base font-semibold tracking-tight text-slate-900">
                AI Use-Case Tracker
              </span>
            </Link>
            {user && (
              <nav className="flex gap-1 self-start rounded-xl bg-slate-100/80 p-1">
                <NavLink to="/" end className={linkClass}>
                  My use cases
                </NavLink>
                {isManager && (
                  <>
                    <NavLink to="/review" className={linkClass}>
                      Review
                    </NavLink>
                    <NavLink to="/dashboard" className={linkClass}>
                      Dashboard
                    </NavLink>
                  </>
                )}
              </nav>
            )}
          </div>
          {user && (
            <div className="flex items-center gap-3 text-sm">
              <div className="flex items-center gap-2.5">
                <Avatar name={name} />
                <div className="leading-tight">
                  <p className="font-medium text-slate-800">{name}</p>
                  <p className="text-xs text-slate-500">{isManager ? 'Manager' : 'Employee'}</p>
                </div>
              </div>
              <button onClick={handleLogout} className="btn-secondary">
                <LogoutIcon className="h-4 w-4" />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}
