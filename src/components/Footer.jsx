import { GITHUB_REPO_URL } from '../lib/constants'

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 text-sm text-slate-500">
        <span>AI Use-Case Tracker</span>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-indigo-600 hover:text-indigo-800"
        >
          View the code on GitHub
        </a>
      </div>
    </footer>
  )
}
