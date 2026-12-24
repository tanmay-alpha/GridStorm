import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router'
import { ThemeProvider } from '../../lib/theme'
import { AppLayout } from './AppLayout'
import { WORKSPACE_NAV, RESEARCH_NAV } from './navigation'
import NotFound from './NotFound'

function renderAt(path: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/studio" element={<p>studio</p>} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  // Health probe stays pending; the disclaimer must not depend on it.
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AppLayout', () => {
  it('separates workspace links from advanced research and marks the active route', () => {
    expect(WORKSPACE_NAV.map((n) => n.label)).toEqual(['Explore', 'Data', 'Simulate', 'Compare', 'Mitigation', 'Library'])
    expect(RESEARCH_NAV.map((n) => n.label)).toEqual(['Workbench', 'Contingency', 'Operations', 'Benchmarks', 'Methods'])
    renderAt('/studio')
    expect(screen.getByRole('link', { name: 'Simulate' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Advanced research')).toBeInTheDocument()
  })
  it('offers the beginner’s guide in the header and explains the current page', () => {
    renderAt('/studio')
    expect(screen.getByRole('link', { name: 'How to use GridStorm' })).toHaveAttribute('href', '/start')
    expect(screen.getByTestId('page-help')).toHaveAttribute('data-page', 'studio')
    // Research menu entries keep their short accessible name; the description is attached separately.
    expect(screen.getByRole('link', { name: 'Workbench' })).toHaveAccessibleDescription('Published studies you can reproduce')
  })
  it('closes the Advanced research menu after one of its links is followed', () => {
    renderAt('/studio')
    const details = screen.getByText('Advanced research').closest('details') as HTMLDetailsElement
    details.open = true
    fireEvent.click(screen.getByRole('link', { name: 'Workbench' }))
    expect(details.open).toBe(false)
  })
  it('shows the safety disclaimer without any breakpoint-hidden class (VER-012)', () => {
    renderAt('/studio')
    const notes = screen.getAllByText(/not a real-time control system/i)
    expect(notes).toHaveLength(1)
    // Tailwind `hidden` (display:none) with an `xl:inline` override hid it below 1280 px.
    let el: HTMLElement | null = notes[0] ?? null
    while (el) {
      expect(el.className.toString()).not.toMatch(/(^|\s)hidden(\s|$)/)
      el = el.parentElement
    }
  })
})

describe('document titles (WCAG 2.4.2)', () => {
  it('titles nav routes from the nav label', () => {
    renderAt('/studio')
    expect(document.title).toBe('Crisis Studio · GridStorm')
  })

  it('titles the 404 page instead of the bare app name', () => {
    renderAt('/no-such-page')
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(document.title).toBe('Page not found · GridStorm')
  })
})
