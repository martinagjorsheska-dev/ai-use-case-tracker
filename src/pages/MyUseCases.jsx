import { useAuth } from '../context/AuthContext'

// Placeholder until feature/use-case-form adds the list and the form.
export default function MyUseCases() {
  const { profile } = useAuth()
  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">My use cases</h1>
      <p className="mt-2 text-slate-600">
        Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}! Your AI use cases will appear here.
      </p>
    </div>
  )
}
