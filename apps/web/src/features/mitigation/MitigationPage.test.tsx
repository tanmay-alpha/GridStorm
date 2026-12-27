import { readFileSync } from 'node:fs'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '../../lib/theme'
import MitigationPage from './MitigationPage'

// Map and charts need WebGL/canvas; their own suites cover them.
vi.mock('../../components/map/BranchValueMap', () => ({ BranchValueMap: () => <div>network map</div> }))
vi.mock('../../components/ui/Chart', () => ({ Chart: ({ testId }: { testId?: string }) => <div data-testid={testId} /> }))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('MitigationPage — live runs', () => {
  const read = (id: string) => JSON.parse(readFileSync(`../../data/artifacts/pypsa/${id}.json`, 'utf8')).payload
  const baseline = read('pglib-case14-ieee-baseline')
  const outage = read('pglib-case14-ieee-gen-1-outage')
  const presetId = outage.scenario_id as string
  const spec = {
    schema_version: 'stormspec/1.0', id: presetId, name: 'gen-1 outage', dataset: { network_id: outage.network_id },
    horizon: { start: 0, snapshots: 1 }, events: [{ type: 'generator_outage', asset_id: 'gen-1' }],
    mitigation: { storage_dispatch: true, curtailment: true, load_shedding: { enabled: true, voll_eur_per_mwh: 10000 } },
  }

  it.each([
    ['describes the preset the crisis run was submitted from', presetId, outage.scenario_hash, true],
    ['does not describe an edited run by the preset whose id it kept', null, 'preset-hash', false],
    ['does not describe a run by a preset that changed afterwards', presetId, 'newer-preset-hash', false],
  ])('%s', async (_label, recordId, recordHash, described) => {
    const results: Record<string, typeof outage> = { base: baseline, crisis: outage, mitigated: outage }
    const recordRequest = vi.fn()
    vi.stubGlobal('fetch', vi.fn(async (input: string) => {
      const path = new URL(input, 'http://localhost').pathname
      const ok = (data: unknown) => new Response(JSON.stringify(data), { status: 200 })
      const [, id, sub] = /^\/api\/v1\/simulations\/([^/]+)(\/result)?$/.exec(path) ?? []
      const result = id ? results[id] : undefined
      if (result)
        return ok(sub ? result : {
          id, scenario_id: result.scenario_id, scenario_record_id: id === 'crisis' ? recordId : null, scenario_hash: result.scenario_hash,
          network_id: result.network_id, status: 'completed', result_available: true, stage: 'done', stage_history: [],
          execution_mode: 'live', outcome: result.outcome, solver: result.solver, error: null,
        })
      if (path === `/api/v1/scenarios/${presetId}`) {
        recordRequest()
        return ok({ id: presetId, hash: recordHash, spec, preset: true })
      }
      return new Response(JSON.stringify({ error: { code: 'not_found', message: path } }), { status: 404 })
    }))
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/mitigation?baseline=base&crisis=crisis&mitigation=mitigated']}>
            <Routes>
              <Route path="/mitigation" element={<MitigationPage />} />
            </Routes>
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>,
    )
    const brief = await screen.findByTestId('grid-impact-brief', undefined, { timeout: 7_000 })
    const showAll = within(brief).queryByRole('button', { name: /^Show all/ })
    if (showAll) fireEvent.click(showAll)
    if (described) {
      await waitFor(() => expect(brief).toHaveTextContent('load shedding allowed as a penalised last resort'))
      return
    }
    // Let a wrongly used record reach the brief before asserting its absence.
    await new Promise((r) => setTimeout(r, 200))
    expect(brief).not.toHaveTextContent('load shedding allowed')
    expect(recordRequest).toHaveBeenCalledTimes(recordId ? 1 : 0)
  })
})
