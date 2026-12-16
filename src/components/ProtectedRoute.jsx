import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Spinner from './Spinner'

// Pages behind login. Not logged in -> login page.
// With managerOnly, employees are sent back to their own use cases.
// (This only hides pages; the real protection is RLS in the database.)
export default function ProtectedRoute({ managerOnly = false }) {
  const { user, isManager, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (managerOnly && !isManager) return <Navigate to="/" replace />
  return <Outlet />
}

// Login and sign-up: already logged in -> home.
export function PublicOnlyRoute() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (user) return <Navigate to="/" replace />
  return <Outlet />
}
