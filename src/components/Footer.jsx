import { GITHUB_REPO_URL } from '../lib/constants'
import { GithubIcon, Logo } from './Icons'

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/70 bg-white/60">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-slate-500">
        <span className="flex items-center gap-2">
          <Logo className="h-5 w-5" />
          AI Use-Case Tracker · built with Claude Code
        </span>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition hover:text-indigo-700"
        >
          <GithubIcon className="h-4 w-4" />
          View the code on GitHub
        </a>
      </div>
    </footer>
  )
}
