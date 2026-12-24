import { afterEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { NAV } from '../../components/layout/navigation'
import { GLOSSARY, PAGE_GUIDES, guideFor } from './content'
import GettingStartedPage from './GettingStartedPage'
import { PageHelp } from './PageHelp'

afterEach(() => localStorage.clear())

describe('guideFor', () => {
  it('matches a route and its sub-routes, but not a longer name sharing the prefix', () => {
    expect(guideFor('/runs/f5a21b59')?.key).toBe('runs')
    expect(guideFor('/data/opsd-de-load-forecast')?.key).toBe('data')
    expect(guideFor('/mitigation/scigrid-storage')?.key).toBe('mitigation')
    expect(guideFor('/database')).toBeNull()
    expect(guideFor('/')).toBeNull()
    expect(guideFor('/start')).toBeNull()
  })

  it('has a guide for every page in the menu, and every term it cites exists', () => {
    for (const n of NAV) expect(guideFor(n.to), n.to).not.toBeNull()
    const keys = new Set(GLOSSARY.map((t) => t.key))
    for (const g of PAGE_GUIDES) for (const k of g.terms) expect(keys.has(k), `${g.key}: ${k}`).toBe(true)
  })
})

function helpAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PageHelp />
    </MemoryRouter>,
  )
}

describe('PageHelp', () => {
  it('states the page purpose and shows the steps and terms only when asked', () => {
    helpAt('/studio')
    const bar = screen.getByTestId('page-help')
    expect(bar).toHaveTextContent('Crisis Studio')
    expect(screen.queryByTestId('page-help-panel')).toBeNull()
    fireEvent.click(screen.getByTestId('page-help-toggle'))
    const panel = screen.getByTestId('page-help-panel')
    expect(within(panel).getAllByRole('listitem')).toHaveLength(4)
    expect(within(panel).getByText('Baseline')).toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: /Full beginner’s guide/ })).toHaveAttribute('href', '/start')
  })

  it('stays hidden on that page after closing, other pages keep their bar, and the guide can restore it', () => {
    const first = helpAt('/explore')
    fireEvent.click(screen.getByRole('button', { name: 'Hide these tips on this page' }))
    expect(screen.queryByTestId('page-help')).toBeNull()
    first.unmount()

    const again = helpAt('/explore')
    expect(screen.queryByTestId('page-help')).toBeNull()
    again.unmount()

    const other = helpAt('/data')
    expect(screen.getByTestId('page-help')).toHaveAttribute('data-page', 'data')
    other.unmount()

    const guide = render(
      <MemoryRouter>
        <GettingStartedPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByTestId('reset-page-tips'))
    expect(screen.getByText(/every page shows its tips bar again/)).toBeInTheDocument()
    guide.unmount()

    helpAt('/explore')
    expect(screen.getByTestId('page-help')).toHaveAttribute('data-page', 'explore')
  })

  it('steps aside during the guided demo, which has its own step banner', () => {
    helpAt('/runs/f5a21b59?guide=1')
    expect(screen.queryByTestId('page-help')).toBeNull()
  })

  it('ignores a corrupt stored value instead of crashing', () => {
    localStorage.setItem('gridstorm-help-hidden', '{not json')
    helpAt('/library')
    expect(screen.getByTestId('page-help')).toBeInTheDocument()
  })
})

describe('Getting started page', () => {
  it('starts the guided demo and links every page it explains to a real route', () => {
    render(
      <MemoryRouter>
        <GettingStartedPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'How to use GridStorm' })).toBeInTheDocument()
    expect(screen.getByTestId('start-guided-demo')).toHaveAttribute(
      'href',
      '/studio?network=pglib-case14-ieee&preset=pglib-case14-ieee-gen-1-outage&guide=1',
    )
    const routes = new Set<string>(NAV.map((n) => n.to))
    for (const g of PAGE_GUIDES) expect(routes.has(screen.getByTestId(`start-page-${g.key}`).getAttribute('href')!), g.key).toBe(true)
    expect(document.title).toBe('How to use GridStorm · GridStorm')
  })
})
