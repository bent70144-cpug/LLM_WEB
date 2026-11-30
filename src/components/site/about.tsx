import type { SiteStats } from '@/lib/types'

export function About({ stats }: { stats: SiteStats | null }) {
  return (
    <section className="mx-auto max-w-2xl px-6 py-12" aria-labelledby="about-title">
      <h1 id="about-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
        About Us
      </h1>
      <p className="mt-2 text-sm text-zinc-500">
        {stats
          ? `Tracking ${stats.models} models from ${stats.countries} countries across ${stats.benchmarks} benchmarks and ${stats.results.toLocaleString()} validated results.`
          : 'An independent index of LLM benchmarks.'}
      </p>

      <div className="mt-8 space-y-5 text-[15px] leading-7 text-zinc-600">
        <p>
          This site is an independent index of large language models and the benchmarks that
          measure them. Every model is profiled by developer, country of origin, architecture,
          context window, pricing, and license — and every benchmark score it has recorded is
          shown with its source.
        </p>
        <p>
          The data comes from a structured LLM benchmarking research knowledge base compiled
          in November 2026 from primary sources: benchmark papers, official leaderboards,
          model announcements, and aggregator snapshots. Each result row keeps the exact
          published score, metric, configuration, evaluation organization, date, and the URL it
          was verified from.
        </p>
      </div>

      <h2 className="mt-10 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
        Our data principles
      </h2>
      <dl className="mt-4 divide-y divide-zinc-100 border-t border-zinc-200">
        {[
          [
            'One benchmark, one leaderboard',
            'Benchmarks are independent evaluation systems. We never average, combine, or re-rank results across them — there is no composite score on this site.',
          ],
          [
            'Provenance is mandatory',
            'Every score links to the source it was published at. If a result could not be verified, it is not shown.',
          ],
          [
            'Explicit missing information',
            'When a vendor does not disclose a detail (parameter count, context window, pricing), we say so rather than estimating.',
          ],
        ].map(([term, definition]) => (
          <div key={term} className="py-3.5">
            <dt className="text-sm font-medium text-zinc-900">{term}</dt>
            <dd className="mt-1 text-sm leading-6 text-zinc-500">{definition}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-10 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
        How to use the site
      </h2>
      <dl className="mt-4 divide-y divide-zinc-100 border-t border-zinc-200">
        {[
          [
            'Models',
            'Searchable directory of every profiled model. Each entry opens a full profile with architecture, context window, pricing, and every validated benchmark result.',
          ],
          [
            'Model Map',
            'A world map that plots models by the country they were built in or belong to — a picture of where frontier AI is actually being built.',
          ],
          [
            'Benchmark leaderboards',
            'Comparable-configuration rankings per benchmark, exactly as published by each evaluation system.',
          ],
        ].map(([term, definition]) => (
          <div key={term} className="py-3.5">
            <dt className="text-sm font-medium text-zinc-900">{term}</dt>
            <dd className="mt-1 text-sm leading-6 text-zinc-500">{definition}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
