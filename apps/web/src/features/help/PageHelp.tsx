import { useId, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ArrowRight, ChevronDown, CircleHelp, X } from 'lucide-react'
import { cn } from '../../components/ui/cn'
import { guideFor, term, type PageGuide } from './content'
import { hiddenHelp, hideHelp } from './prefs'

/**
 * One-line "what is this page for" bar under the header, with the how-to steps and key terms one
 * click away. Closed bars stay closed (per page) until "Show page tips again" on /start.
 */
export function PageHelp() {
  const { pathname, search } = useLocation()
  const guide = guideFor(pathname)
  // The guided demo (guide=1) has its own numbered step banner; a second guide would compete with it
  // and push the demo's first-screen findings below the fold.
  if (!guide || new URLSearchParams(search).get('guide') === '1') return null
  // Keyed by page: open/closed state does not leak from one page to the next.
  return <HelpBar key={guide.key} guide={guide} />
}

function HelpBar({ guide }: { guide: PageGuide }) {
  const [hidden, setHidden] = useState(() => hiddenHelp().has(guide.key))
  const [open, setOpen] = useState(false)
  const panelId = useId()
  if (hidden) return null
  return (
    <aside
      aria-label={`About this page: ${guide.title}`}
      data-testid="page-help"
      data-page={guide.key}
      className="shrink-0 border-b border-line bg-accent-soft/50 text-sm"
    >
      <div className="flex min-h-10 items-center gap-2 px-3 sm:px-4">
        <CircleHelp aria-hidden className="size-4 shrink-0 text-accent" />
        <p className="min-w-0 flex-1 truncate text-fg-muted" title={guide.purpose}>
          <span className="font-semibold text-fg">{guide.title}</span>
          <span className="hidden sm:inline"> · {guide.purpose}</span>
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={() => setOpen((o) => !o)}
          data-testid="page-help-toggle"
          className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded px-2 font-medium text-accent hover:bg-accent-soft"
        >
          <span className="sm:hidden">How to use</span>
          <span className="hidden sm:inline">How to use this page</span>
          <ChevronDown aria-hidden className={cn('size-4 transition-transform', open && 'rotate-180')} />
        </button>
        <button
          type="button"
          aria-label="Hide these tips on this page"
          title="Hide these tips on this page"
          onClick={() => {
            hideHelp(guide.key)
            setHidden(true)
          }}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded text-fg-muted hover:bg-accent-soft hover:text-fg"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      {open && (
        <div
          id={panelId}
          className="grid max-h-[50vh] gap-4 overflow-auto border-t border-line/70 px-3 pb-4 pt-3 sm:px-4 md:grid-cols-[1.3fr_1fr]"
          data-testid="page-help-panel"
        >
          <div className="min-w-0">
            <p className="text-fg sm:hidden">{guide.purpose}</p>
            <p className="font-medium text-fg">
              This page answers: <span className="italic">“{guide.question}”</span>
            </p>
            <ol className="mt-2 flex list-none flex-col gap-1.5">
              {guide.steps.map((s, i) => (
                <li key={s} className="flex gap-2 text-fg-muted">
                  <span aria-hidden className="tabular flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-2xs font-semibold text-accent-fg">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              {guide.next && (
                <Link to={guide.next.to} className="inline-flex min-h-6 items-center gap-1 font-medium text-accent hover:underline">
                  {guide.next.label} <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              )}
              <Link to="/start" className="inline-flex min-h-6 items-center gap-1 font-medium text-accent hover:underline">
                Full beginner’s guide <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </div>
          </div>
          <div className="min-w-0 rounded-lg border border-line bg-surface p-3 text-xs">
            <p className="gs-label mb-2">Words used on this page</p>
            <dl>
            {guide.terms.map((k) => {
              const t = term(k)
              return (
                <div key={k} className="mb-2 last:mb-0">
                  <dt className="font-semibold text-fg">{t.term}</dt>
                  <dd className="text-fg-muted">{t.plain}</dd>
                </div>
              )
            })}
            </dl>
          </div>
        </div>
      )}
    </aside>
  )
}
