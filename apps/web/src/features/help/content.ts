import { GUIDED_DEMO_URL } from '../studio/flow'

/**
 * Plain-language help: what each page is for and how to use it, the key terms, and the FAQ.
 * One source for the per-page help bar (PageHelp) and the Getting started page (/start), so the two
 * never disagree. Written for someone who has never studied power systems.
 */

export type TermKey =
  | 'grid'
  | 'bus'
  | 'line'
  | 'generator'
  | 'demand'
  | 'mw-mwh'
  | 'scenario'
  | 'baseline'
  | 'unserved'
  | 'congestion'
  | 'curtailment'
  | 'snapshot'
  | 'voll'
  | 'cost-units'
  | 'n-1'
  | 'provenance'

export interface Term {
  key: TermKey
  term: string
  plain: string
}

export const GLOSSARY: readonly Term[] = [
  { key: 'grid', term: 'Power grid (network)', plain: 'The whole system that carries electricity from power plants to homes and factories: plants, wires and substations.' },
  { key: 'bus', term: 'Bus', plain: 'A connection point in the grid, usually a substation. Power plants, consumers and lines all attach to buses.' },
  { key: 'line', term: 'Line, transformer, branch', plain: 'The connections between buses. Lines are the wires; transformers change voltage. Together they are called branches.' },
  { key: 'generator', term: 'Generator', plain: 'A power plant or generating unit: gas, coal, nuclear, wind, solar, hydro.' },
  { key: 'demand', term: 'Demand (load)', plain: 'How much electricity customers want at a given moment.' },
  { key: 'mw-mwh', term: 'MW and MWh', plain: 'MW (megawatt) is power at one instant. MWh (megawatt-hour) is energy: 1 MW kept up for 1 hour. Roughly, 1 MWh is what a thousand homes use in an hour.' },
  { key: 'scenario', term: 'Scenario (crisis)', plain: 'A "what if" you define: which parts break, how much demand rises, how much wind or sun is missing.' },
  { key: 'baseline', term: 'Baseline', plain: 'The same grid on a normal day with nothing broken. Comparing a crisis with its baseline shows what the crisis changed.' },
  { key: 'unserved', term: 'Unserved energy', plain: 'Electricity customers wanted but did not get: the size of the blackout, in MWh. Zero means everyone was supplied.' },
  { key: 'congestion', term: 'Congestion (line loading)', plain: 'How full a line is compared with its limit. A congested line is at its limit, like a road in a traffic jam.' },
  { key: 'curtailment', term: 'Curtailment', plain: 'Wind or solar power that was available but not used, usually because the grid could not carry it.' },
  { key: 'snapshot', term: 'Snapshot', plain: 'One time step of a simulation, for example one hour. Some grids have one snapshot, others a day or a week of them.' },
  { key: 'voll', term: 'VOLL (value of lost load)', plain: 'A penalty the model pays for each MWh of blackout. A high value makes the model try hard to keep customers supplied.' },
  { key: 'cost-units', term: 'Cost units', plain: 'Model costs are in the unit the dataset uses. Benchmark grids use nominal cost units, not euros, so treat them as relative numbers.' },
  { key: 'n-1', term: 'N-1 security', plain: 'A grid is "N-1 secure" if it keeps working after losing any single line or plant. Grid operators plan for this.' },
  { key: 'provenance', term: 'Provenance', plain: 'Where a number comes from: observed (measured), estimated, synthetic (made up for testing), modeled, or calculated.' },
]

const TERM_BY_KEY = new Map(GLOSSARY.map((t) => [t.key, t]))
export const term = (key: TermKey): Term => TERM_BY_KEY.get(key)!

export interface PageGuide {
  /** Stable key, also used to remember a dismissed help bar. */
  key: string
  /** Route prefix the guide applies to. */
  path: string
  title: string
  /** One sentence: what the page is for. */
  purpose: string
  /** The question the page answers, in the user's words. */
  question: string
  steps: readonly string[]
  terms: readonly TermKey[]
  /** Where most people go next. */
  next?: { label: string; to: string }
  /** Advanced pages are research tools; the core workflow is the rest. */
  advanced?: boolean
}

export const PAGE_GUIDES: readonly PageGuide[] = [
  {
    key: 'explore',
    path: '/explore',
    title: 'Grid Explorer',
    purpose: 'See what a power grid is made of: substations, lines, transformers and power plants.',
    question: 'What does this grid look like, and what is in it?',
    steps: [
      'Pick a grid from the list. IEEE 14-bus is small and easiest to start with; SciGRID Germany is a real-country model.',
      'Click any dot (a bus) or line to see its details and where the data comes from.',
      'Press Ctrl K to search for an asset; use the layer and voltage filters to hide what you do not need.',
    ],
    terms: ['bus', 'line', 'generator'],
    next: { label: 'Break something in this grid', to: '/studio' },
  },
  {
    key: 'data',
    path: '/data',
    title: 'Data Observatory',
    purpose: 'Browse the real-world and model data behind GridStorm: electricity demand, weather and the grid models.',
    question: 'Where do the numbers come from, and what did real stress days look like?',
    steps: [
      'Pick a category, then open a dataset card.',
      'Read its source, licence and coverage; plot its time series (gaps stay gaps, never zero).',
      'Download it as CSV where the licence allows, or use it in a scenario where a mapping exists.',
    ],
    terms: ['demand', 'provenance'],
    next: { label: 'Turn a stress day into a crisis', to: '/studio' },
  },
  {
    key: 'studio',
    path: '/studio',
    title: 'Crisis Studio',
    purpose: 'Set up a "what if" crisis on a grid and run the simulation.',
    question: 'What happens if this plant or line fails, demand spikes, or the wind stops?',
    steps: [
      'Choose a grid.',
      'Choose a ready-made crisis (for example "loss of a generator"), or change outages, demand and renewables yourself.',
      'Review the settings. GridStorm checks them before anything runs and tells you what is wrong.',
      'Press Run. The result page opens and shows the progress; a live run usually finishes within seconds to a minute.',
    ],
    terms: ['scenario', 'baseline', 'voll'],
    next: { label: 'Not sure? Start the guided demo', to: GUIDED_DEMO_URL },
  },
  {
    key: 'runs',
    path: '/runs',
    title: 'Run result',
    purpose: 'Read what happened in your crisis: did the grid still supply everyone, and where did it struggle?',
    question: 'How bad was it?',
    steps: [
      'Start with the coloured outcome box: "Feasible" means the model found a way to run the grid, possibly by cutting some customers off.',
      'Unserved energy is the blackout size; demand served is the share of the demand that was met.',
      'On a crisis run, press "Compare with baseline" to see the difference from a normal day.',
      'Download the result and its reproduction files under "Reproduce & download".',
    ],
    terms: ['unserved', 'congestion', 'curtailment', 'cost-units'],
    next: { label: 'See all runs in the Library', to: '/library' },
  },
  {
    key: 'compare',
    path: '/compare',
    title: 'Compare & Replay',
    purpose: 'Put two runs side by side, usually a crisis and its normal-day baseline.',
    question: 'What exactly changed because of the crisis?',
    steps: [
      'Pick two finished runs on the same grid (A is usually the baseline, B the crisis), or arrive here from a result page.',
      'Read the table: Δ is B minus A. Percentages change in percentage points (pp).',
      'Use the map replay to step through line loading, one snapshot at a time.',
    ],
    terms: ['baseline', 'congestion', 'mw-mwh'],
  },
  {
    key: 'mitigation',
    path: '/mitigation',
    title: 'Mitigation studies',
    purpose: 'Check whether a fix, such as using battery storage, makes a crisis less severe.',
    question: 'Does this countermeasure actually help?',
    steps: [
      'Open a study card.',
      'Each study puts the normal day, the crisis and the crisis with the fix side by side.',
      'The page says plainly when a fix does not change the outcome.',
    ],
    terms: ['baseline', 'unserved'],
  },
  {
    key: 'library',
    path: '/library',
    title: 'Library',
    purpose: 'Every simulation that has been run on this server, plus saved scenarios.',
    question: 'Where is the run I (or someone else) made earlier?',
    steps: [
      'Find a run in "Simulation runs" and open it to read its result.',
      'Below it: saved scenarios, every dataset with its licence, and the published research files.',
    ],
    terms: ['scenario'],
  },
  {
    key: 'workbench',
    path: '/workbench',
    title: 'Research Workbench',
    purpose: 'Published research studies with their assumptions, results and a downloadable reproduction recipe.',
    question: 'How was this study done, and how can I reproduce it?',
    steps: ['Choose a grid, then a study.', 'Read the question, assumptions and results; download the reproduction manifest.'],
    terms: ['provenance'],
    advanced: true,
  },
  {
    key: 'contingency',
    path: '/contingency',
    title: 'Contingency analysis',
    purpose: 'Tests what happens when each line or transformer fails, one at a time.',
    question: 'Which single failure would hurt this grid the most?',
    steps: ['Choose a grid.', 'Read the ranking of failures and what each one causes: overloads, voltage problems or islands.'],
    terms: ['n-1', 'congestion'],
    advanced: true,
  },
  {
    key: 'operations',
    path: '/operations',
    title: 'Operations replay',
    purpose: 'Replays automated "operator" agents running a small grid in 5-minute steps.',
    question: 'How long can a simple operator strategy keep the grid running?',
    steps: ['Choose an episode and an agent.', 'Play the replay and compare how long each agent survives.'],
    terms: ['congestion'],
    advanced: true,
  },
  {
    key: 'benchmarks',
    path: '/benchmarks',
    title: 'Benchmarks',
    purpose: 'Accuracy and speed checks of the methods GridStorm uses.',
    question: 'Can I trust these methods?',
    steps: ['Browse each benchmark; every number comes from a published, checksummed file.'],
    terms: ['n-1'],
    advanced: true,
  },
  {
    key: 'methods',
    path: '/methods',
    title: 'Methods',
    purpose: 'The equations, assumptions and limitations behind every number in GridStorm.',
    question: 'How is each result calculated?',
    steps: ['Read the section for the metric you care about; each links to its source document.'],
    terms: ['provenance', 'mw-mwh'],
    advanced: true,
  },
]

/** The guide for a pathname (longest matching prefix), or null for pages without one. */
export function guideFor(pathname: string): PageGuide | null {
  let best: PageGuide | null = null
  for (const g of PAGE_GUIDES) {
    if ((pathname === g.path || pathname.startsWith(`${g.path}/`)) && (!best || g.path.length > best.path.length)) best = g
  }
  return best
}

export const FAQ: readonly { q: string; a: string }[] = [
  { q: 'Is this live data from a real grid?', a: 'No. GridStorm runs models of open research grids. Some inputs come from real published data (for example German demand forecasts), but nothing is connected to a live grid, and results are not predictions of real blackouts.' },
  { q: 'Do I need an account or to install anything?', a: 'No. You use GridStorm in your browser, and the simulations run on a public server. Nothing you do can affect a real power system.' },
  { q: 'Why does the first page take so long to load?', a: 'The free server goes to sleep when nobody uses it. The first request wakes it up, which takes about 30 seconds and sometimes up to a minute; the header shows "Checking server…" meanwhile.' },
  { q: 'Why can some grids not be run live?', a: 'Large grids such as SciGRID Germany need more memory than the free server has. For those, GridStorm shows clearly labelled precomputed results of the ready-made scenarios.' },
  { q: 'Why are most costs not in euros?', a: 'Each dataset declares its own cost unit. Only the Belgium model has costs in euros. The other grids use nominal or illustrative cost units, so GridStorm never presents those as money. Compare costs only within the same grid.' },
  { q: 'Can I reuse the results?', a: 'Yes. Every run can be downloaded with a manifest of exactly how it was produced, and the code is open source (MIT). Data keeps its own licence, shown next to it.' },
]
