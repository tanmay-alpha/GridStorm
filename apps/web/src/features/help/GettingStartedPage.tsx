import { useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  BatteryCharging,
  CircleHelp,
  Factory,
  GitCompareArrows,
  Lightbulb,
  Map,
  PlayCircle,
  ShieldAlert,
  Users,
  Zap,
} from 'lucide-react'
import { useDocumentTitle } from '../../lib/title'
import { GUIDED_DEMO_URL } from '../studio/flow'
import { FAQ, GLOSSARY, PAGE_GUIDES } from './content'
import { showAllHelp } from './prefs'

const FIRST_RUN = [
  {
    icon: PlayCircle,
    title: 'Open the guided demo',
    text: 'It opens Crisis Studio with a ready-made crisis on a small test grid (IEEE 14-bus): its biggest power plant, generator gen-1, suddenly goes offline.',
  },
  {
    icon: Factory,
    title: 'Read what fails, then press Run',
    text: 'The Studio shows which plant fails and how much generating capacity is left compared with demand. Press "Run this crisis". The server solves the grid in a few seconds.',
  },
  {
    icon: Lightbulb,
    title: 'Read the result',
    text: 'The result page tells you whether the grid could still supply everyone. "Unserved energy" is the size of the blackout; "demand served" is the share of customers who still got power.',
  },
  {
    icon: GitCompareArrows,
    title: 'Compare with a normal day',
    text: 'Press "Compare with baseline". GridStorm runs (or reuses) the same grid with nothing broken and shows exactly what the crisis changed.',
  },
  {
    icon: BatteryCharging,
    title: 'Try your own crisis',
    text: 'Back in Crisis Studio, pick another grid or preset, or change outages, demand and wind/solar yourself. GridStorm checks your settings before running.',
  },
]

const core = PAGE_GUIDES.filter((g) => !g.advanced)
const advanced = PAGE_GUIDES.filter((g) => g.advanced)

function PageList({ guides }: { guides: typeof PAGE_GUIDES }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {guides.map((g) => (
        <li key={g.key}>
          <Link
            to={g.path === '/runs' ? '/library' : g.path}
            className="group flex h-full flex-col rounded-[10px] border border-line bg-surface p-4 shadow-panel transition-colors hover:border-accent"
            data-testid={`start-page-${g.key}`}
          >
            <span className="flex items-center gap-2 font-semibold text-fg group-hover:text-accent">
              {g.title}
              <ArrowRight aria-hidden className="ml-auto size-4 text-fg-subtle group-hover:text-accent" />
            </span>
            <span className="mt-1 text-sm text-fg-muted">{g.purpose}</span>
            {g.path === '/runs' && <span className="mt-1 text-xs text-fg-subtle">Opens after each run, or from any run in the Library.</span>}
            <span className="mt-2 text-xs italic text-fg-subtle">“{g.question}”</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function GettingStartedPage() {
  useDocumentTitle('How to use GridStorm')
  const [tipsReset, setTipsReset] = useState(false)
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <p className="gs-label text-accent">Beginner’s guide · about 3 minutes</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">How to use GridStorm</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-fg-muted">
        No power-systems background needed. This page explains what GridStorm is for, walks you through your first simulation and
        explains every page and every word you will meet.
      </p>
      <nav aria-label="On this page" className="mt-5 flex flex-wrap gap-2 text-sm">
        {[
          ['#what', 'What is it?'],
          ['#first-run', 'Your first simulation'],
          ['#pages', 'Every page'],
          ['#words', 'Words'],
          ['#faq', 'FAQ'],
        ].map(([href, label]) => (
          <a key={href} href={href} className="inline-flex min-h-8 items-center rounded-full border border-line bg-surface px-3 hover:border-accent hover:text-accent">
            {label}
          </a>
        ))}
      </nav>

      <section id="what" className="mt-12 scroll-mt-4" aria-labelledby="what-title">
        <h2 id="what-title" className="text-xl font-semibold tracking-tight">
          What is GridStorm, in one minute
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-[10px] border border-line bg-surface p-5 shadow-panel">
            <Zap aria-hidden className="size-5 text-accent" />
            <h3 className="mt-2 font-semibold">The problem</h3>
            <p className="mt-1 text-sm leading-relaxed text-fg-muted">
              An electricity grid must produce exactly as much power as people use, every second. When a power plant trips, a line breaks, demand
              spikes in a cold snap or the wind drops, the rest of the grid has to cope, or some customers lose power.
            </p>
          </div>
          <div className="rounded-[10px] border border-line bg-surface p-5 shadow-panel">
            <Map aria-hidden className="size-5 text-accent" />
            <h3 className="mt-2 font-semibold">What GridStorm does</h3>
            <p className="mt-1 text-sm leading-relaxed text-fg-muted">
              It is a “what if” simulator for those emergencies. You pick an open research grid, describe a crisis, and GridStorm solves it with
              the same open-source tools researchers use (PyPSA with the HiGHS solver), then shows how big the blackout would be, which lines
              overload and how it compares with a normal day.
            </p>
          </div>
          <div className="rounded-[10px] border border-line bg-surface p-5 shadow-panel">
            <Users aria-hidden className="size-5 text-accent" />
            <h3 className="mt-2 font-semibold">Who it is for</h3>
            <p className="mt-1 text-sm leading-relaxed text-fg-muted">
              Students learning how grids work, researchers who need reproducible stress tests with every assumption written down, and
              anyone curious about why blackouts happen and what helps prevent them.
            </p>
          </div>
        </div>
        <div className="mt-4 flex gap-3 rounded-[10px] border border-warn/40 bg-warn-soft/60 p-4 text-sm">
          <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warn" />
          <p>
            <span className="font-semibold">What it is not.</span> GridStorm is not connected to any real grid, does not forecast real events and
            must not be used to operate a power system. Results describe models of research grids. Every number says where it comes from.
          </p>
        </div>
      </section>

      <section id="first-run" className="mt-12 scroll-mt-4" aria-labelledby="first-run-title">
        <h2 id="first-run-title" className="text-xl font-semibold tracking-tight">
          Your first simulation, step by step
        </h2>
        <p className="mt-1 text-sm text-fg-muted">Takes about two minutes. Nothing you do here can break anything.</p>
        <ol className="mt-5 flex flex-col gap-3">
          {FIRST_RUN.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex gap-4 rounded-[10px] border border-line bg-surface p-4 shadow-panel">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-fg" aria-hidden>
                {i + 1}
              </span>
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Icon aria-hidden className="size-4 text-accent" />
                  {title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-fg-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link
          to={GUIDED_DEMO_URL}
          data-testid="start-guided-demo"
          className="mt-5 inline-flex min-h-11 items-center gap-3 rounded-lg bg-accent px-5 py-3 font-semibold text-accent-fg hover:opacity-90"
        >
          Start the guided demo now <ArrowRight aria-hidden className="size-4" />
        </Link>
      </section>

      <section id="pages" className="mt-12 scroll-mt-4" aria-labelledby="pages-title">
        <h2 id="pages-title" className="text-xl font-semibold tracking-tight">
          Every page, and the question it answers
        </h2>
        <p className="mt-1 text-sm text-fg-muted">
          Each page also has a blue bar under the menu: press “How to use this page” there for the steps and the words it uses.
        </p>
        <h3 className="gs-label mb-3 mt-5">Main workspace</h3>
        <PageList guides={core} />
        <h3 className="gs-label mb-3 mt-6">Advanced research (in the “Advanced research” menu)</h3>
        <PageList guides={advanced} />
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <button
            type="button"
            onClick={() => {
              showAllHelp()
              setTipsReset(true)
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 font-medium hover:bg-surface-2"
            data-testid="reset-page-tips"
          >
            <CircleHelp aria-hidden className="size-4 text-accent" /> Show page tips again
          </button>
          <span role="status" className="text-fg-muted">
            {tipsReset ? 'Done: every page shows its tips bar again.' : ''}
          </span>
        </div>
      </section>

      <section id="words" className="mt-12 scroll-mt-4" aria-labelledby="words-title">
        <h2 id="words-title" className="text-xl font-semibold tracking-tight">
          Words you will see, in plain language
        </h2>
        <dl className="mt-4 grid gap-x-6 gap-y-4 rounded-[10px] border border-line bg-surface p-5 shadow-panel sm:grid-cols-2">
          {GLOSSARY.map((t) => (
            <div key={t.key}>
              <dt className="font-semibold">{t.term}</dt>
              <dd className="mt-0.5 text-sm leading-relaxed text-fg-muted">{t.plain}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-fg-muted">
          Exact formulas and units are on the{' '}
          <Link to="/methods" className="font-medium text-accent underline underline-offset-2">
            Methods
          </Link>{' '}
          page.
        </p>
      </section>

      <section id="faq" className="mt-12 scroll-mt-4" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-xl font-semibold tracking-tight">
          Frequently asked questions
        </h2>
        <div className="mt-4 flex flex-col gap-2">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group rounded-[10px] border border-line bg-surface shadow-panel">
              <summary className="flex min-h-11 cursor-pointer items-center px-4 font-medium marker:text-accent">{q}</summary>
              <p className="px-4 pb-4 text-sm leading-relaxed text-fg-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="mt-12 flex flex-wrap gap-3 border-t border-line pt-6">
        <Link to={GUIDED_DEMO_URL} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 font-semibold text-accent-fg hover:opacity-90">
          Start the guided demo <ArrowRight aria-hidden className="size-4" />
        </Link>
        <Link to="/explore" className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-5 font-medium hover:bg-surface-2">
          Explore a grid first
        </Link>
      </div>
    </div>
  )
}
