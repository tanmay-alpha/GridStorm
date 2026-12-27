import { useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Dialog } from 'radix-ui'
import { ChevronDown, CircleHelp, Menu, Moon, Sun, X, Zap } from 'lucide-react'
import { useHealth } from '../../api/hooks'
import { PageHelp } from '../../features/help/PageHelp'
import { useTheme } from '../../lib/themeContext'
import { useDocumentTitle } from '../../lib/title'
import { cn } from '../ui/cn'

import { NAV, RESEARCH_NAV, WORKSPACE_NAV } from './navigation'

function BackendStatus() {
  const h = useHealth()
  const state = h.isPending ? 'checking' : h.error ? 'down' : 'up'
  const label =
    state === 'checking' ? 'Checking server…' : state === 'down' ? 'Server unreachable' : `API ${h.data?.version ?? ''}`
  return (
    <span
      role="status"
      aria-live="polite"
      data-testid="backend-status"
      data-state={state}
      title={state === 'up' && h.data?.git_sha ? `git ${h.data.git_sha}` : label}
      className={cn(
        // min-w-0 + truncate: on narrow screens the longest labels ("Checking server…",
        // "Server unreachable") must shrink instead of widening the header past the viewport.
        'inline-flex min-w-0 max-w-[9.5rem] items-center gap-1.5 rounded border px-2 py-0.5 text-2xs font-medium whitespace-nowrap sm:max-w-none',
        state === 'up' && 'border-ok/40 text-ok',
        state === 'down' && 'border-danger/50 bg-danger-soft text-danger',
        state === 'checking' && 'border-line text-fg-muted',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'size-1.5 shrink-0 rounded-full',
          state === 'up' ? 'bg-ok' : state === 'down' ? 'bg-danger' : 'bg-fg-subtle',
        )}
      />
      <span className="truncate">{label}</span>
    </span>
  )
}

function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      className="inline-flex size-11 items-center justify-center rounded text-fg-muted hover:bg-surface-2 hover:text-fg"
    >
      {theme === 'dark' ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
    </button>
  )
}

function NavItems({
  onNavigate,
  vertical,
  research = false,
  idPrefix,
}: {
  onNavigate?: () => void
  /** Vertical menus show each link's plain-language description under its label. */
  vertical?: boolean
  research?: boolean
  idPrefix: string
}) {
  return (
    <ul className={cn('flex', vertical ? 'flex-col gap-1' : 'items-center gap-1')}>
      {(research ? RESEARCH_NAV : WORKSPACE_NAV).map((n) => {
        const descId = `${idPrefix}-${n.to.slice(1)}`
        return (
          <li key={n.to}>
            <NavLink
              to={n.to}
              onClick={onNavigate}
              title={vertical ? undefined : n.description}
              aria-describedby={vertical ? descId : undefined}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 rounded-lg px-3 text-sm font-medium transition-colors',
                  vertical ? 'flex-col justify-center py-1.5' : 'items-center whitespace-nowrap',
                  isActive ? 'bg-accent-soft text-accent' : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
                )
              }
            >
              {n.label}
              {vertical && (
                <span id={descId} aria-hidden className="text-2xs font-normal text-fg-subtle">
                  {n.description}
                </span>
              )}
            </NavLink>
          </li>
        )
      })}
    </ul>
  )
}

function HelpLink({ onNavigate, block = false }: { onNavigate?: () => void; block?: boolean }) {
  return (
    <NavLink
      to="/start"
      onClick={onNavigate}
      aria-label="How to use GridStorm"
      data-testid="help-link"
      className={({ isActive }) =>
        cn(
          'items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors',
          block ? 'flex min-h-11 border border-accent/40 bg-accent-soft/60 text-accent' : 'hidden min-h-11 sm:inline-flex',
          !block && (isActive ? 'bg-accent-soft text-accent' : 'text-accent hover:bg-accent-soft'),
        )
      }
    >
      <CircleHelp aria-hidden className="size-4 shrink-0" />
      <span className={block ? undefined : 'hidden xl:inline'}>How to use{block && ' GridStorm'}</span>
    </NavLink>
  )
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  // The research dropdown is a native <details>; close it once a link in it is followed so the open
  // panel does not linger over the next page's content.
  const researchMenu = useRef<HTMLDetailsElement>(null)
  const location = useLocation()
  const nav = NAV.find((x) => location.pathname.startsWith(x.to))
  useDocumentTitle(location.pathname === '/' ? 'Overview' : nav?.title ?? null)

  return (
    <div className="flex h-full flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded bg-accent px-3 py-2 text-accent-fg focus:not-sr-only focus:fixed focus:left-2 focus:top-2"
      >
        Skip to main content
      </a>
      <header className="relative z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface px-4 shadow-sm">
        <NavLink to="/" className="group flex shrink-0 items-center gap-2.5 font-semibold tracking-tight text-fg" aria-label="GridStorm home">
          <span className="flex size-8 items-center justify-center rounded-lg border border-accent/20 bg-accent-soft shadow-sm transition-colors group-hover:border-accent/50">
            <Zap aria-hidden className="size-4 text-accent" />
          </span>
          <span className="text-[15px]">GridStorm</span>
        </NavLink>
        <nav aria-label="Main" className="ml-2 hidden min-w-0 flex-1 items-center gap-4 lg:flex">
          <div aria-label="Main workspace"><NavItems idPrefix="nav-main" /></div>
          <details ref={researchMenu} className="group/research relative">
            <summary
              className={cn(
                'flex min-h-11 cursor-pointer list-none items-center gap-1 whitespace-nowrap rounded-lg px-3 text-sm font-medium [&::-webkit-details-marker]:hidden',
                RESEARCH_NAV.some((n) => location.pathname.startsWith(n.to)) ? 'bg-accent-soft text-accent' : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
              )}
            >
              Advanced research
              <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-open/research:rotate-180" />
            </summary>
            <div className="gs-panel absolute right-0 top-full mt-2 w-72 p-2 shadow-xl">
              <NavItems
                research
                vertical
                idPrefix="nav-research"
                onNavigate={() => {
                  if (researchMenu.current) researchMenu.current.open = false
                }}
              />
            </div>
          </details>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-2">
          <HelpLink />
          <BackendStatus />
          <ThemeToggle />
          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                aria-label="Open navigation menu"
                className="inline-flex size-11 items-center justify-center rounded text-fg-muted hover:bg-surface-2 lg:hidden"
              >
                <Menu aria-hidden className="size-4" />
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
              <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-72 overflow-y-auto border-l border-line bg-surface p-3 shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <Dialog.Title className="text-sm font-semibold">Navigation</Dialog.Title>
                  <Dialog.Close asChild>
                    <button type="button" aria-label="Close menu" className="flex size-11 items-center justify-center rounded hover:bg-surface-2">
                      <X aria-hidden className="size-4" />
                    </button>
                  </Dialog.Close>
                </div>
                <Dialog.Description className="sr-only">GridStorm sections</Dialog.Description>
                <nav aria-label="Mobile">
                  <HelpLink block onNavigate={() => setMenuOpen(false)} />
                  <p className="gs-label mb-2 mt-5">Main workspace</p>
                  <NavItems vertical idPrefix="nav-mobile" onNavigate={() => setMenuOpen(false)} />
                  <p className="gs-label mb-2 mt-6">Advanced research</p>
                  <NavItems research vertical idPrefix="nav-mobile-research" onNavigate={() => setMenuOpen(false)} />
                </nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </header>
      <PageHelp />
      <main id="main" tabIndex={-1} className="relative min-h-0 flex-1 overflow-auto focus:outline-none">
        <Outlet />
      </main>
      {/* Safety disclaimer: one line at every width, every route (VER-012). */}
      <footer
        data-testid="safety-disclaimer"
        className="shrink-0 border-t border-line bg-surface px-3 py-1 text-center text-2xs text-fg-subtle"
      >
        Research tool · not a real-time control system
      </footer>
    </div>
  )
}
