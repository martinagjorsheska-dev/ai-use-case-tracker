import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
      <Link to="/" className="mt-4 inline-block font-medium text-indigo-600 hover:text-indigo-800">
        Go to my use cases
      </Link>
    </div>
  )
}
