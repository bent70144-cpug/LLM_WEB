'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { ArrowLeft, MapPin, Search } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  formatCapabilities,
  formatContext,
  formatDate,
  formatPrice,
  formatScore,
  formatUnit,
} from '@/lib/format'
import type { ModelFull, ModelLeaderboardEntry, ModelResult } from '@/lib/types'

export function ModelDetail({
  model,
  results,
  leaderboard,
  onOpenMap,
}: {
  model: ModelFull
  results: ModelResult[]
  leaderboard: ModelLeaderboardEntry[]
  onOpenMap: (code: string) => void
}) {
  const capabilities = formatCapabilities(model.capabilities)

  const links = [
    model.paperUrl ? { label: 'Paper', href: model.paperUrl } : null,
    model.githubUrl ? { label: 'GitHub', href: model.githubUrl } : null,
    model.huggingfaceUrl ? { label: 'Hugging Face', href: model.huggingfaceUrl } : null,
  ].filter((l): l is { label: string; href: string } => l !== null)

  const architecture: Array<[string, ReactNode]> = [
    ['Architecture', model.archSummary ?? 'Not disclosed'],
    ['Total parameters', model.archParams ?? 'Not disclosed'],
    ['Active parameters', model.archActive ?? 'Not disclosed'],
    ['MoE experts', model.archMoeExperts != null ? String(model.archMoeExperts) : '—'],
  ]

  const specs: Array<[string, ReactNode]> = [
    ['Developer', model.developer],
    [
      'Country',
      <button
        key="country"
        type="button"
        onClick={() => onOpenMap(model.country.code)}
        className="inline-flex items-center gap-1 underline underline-offset-2 transition-colors hover:text-zinc-600"
      >
        <MapPin size={13} aria-hidden />
        {model.country.name}
      </button>,
    ],
    ['Released', model.releaseDate ? formatDate(model.releaseDate) : '—'],
    ['Context window', model.contextWindow ? formatContext(model.contextWindow) : 'Not disclosed'],
    [
      'Max output tokens',
      model.maxOutputTokens ? model.maxOutputTokens.toLocaleString() : 'Not disclosed',
    ],
    ['License', model.license ?? 'Not disclosed'],
    [
      'Pricing (per 1M tokens)',
      model.pricingInput != null && model.pricingOutput != null ? (
        <span>
          {formatPrice(model.pricingInput)} in / {formatPrice(model.pricingOutput)} out
          {model.pricingCachedInput != null && (
            <span className="text-zinc-500"> ({formatPrice(model.pricingCachedInput)} cached in)</span>
          )}
        </span>
      ) : (
        'Not disclosed'
      ),
    ],
    [
      'Inference speed',
      model.speedTps != null ? (
        <span>
          {formatScore(model.speedTps)} tokens/s
          {model.ttftSeconds != null && (
            <span className="text-zinc-500"> · {formatScore(model.ttftSeconds)}s to first token</span>
          )}
        </span>
      ) : (
        'Not measured'
      ),
    ],
    ['Input modalities', model.modalitiesIn ?? '—'],
    ['Output modalities', model.modalitiesOut ?? '—'],
    ...(model.archNotes
      ? ([['Architecture notes', <span key="archnotes" className="leading-6">{model.archNotes}</span>]] as Array<[string, ReactNode]>)
      : []),
    ...(links.length > 0
      ? ([
          [
            'Links',
            <span key="links" className="inline-flex flex-wrap gap-x-4 gap-y-1">
              {links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 transition-colors hover:text-zinc-600"
                >
                  {l.label}
                </a>
              ))}
            </span>,
          ],
        ] as Array<[string, ReactNode]>)
      : []),
  ]

  return (
    <section className="mx-auto max-w-4xl px-6 py-12">
      <a
        href="#/"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-500 transition-colors hover:text-zinc-900"
      >
        <ArrowLeft size={14} aria-hidden />
        Models
      </a>

      <div className="mt-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{model.name}</h1>
        <p className="mt-3 text-sm text-zinc-500">
          {model.developer} · {model.country.name}
          {model.releaseDate ? ` · ${formatDate(model.releaseDate)}` : ''}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-zinc-300 px-2.5 py-0.5 text-xs font-medium text-zinc-500">
            {model.openWeights ? 'Open weights' : 'Proprietary API'}
          </span>
          {model.family && (
            <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-xs font-medium text-zinc-500">
              {model.family} family
            </span>
          )}
          {model.status !== 'active' && (
            <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide text-zinc-400">
              {model.status}
            </span>
          )}
        </div>
      </div>

      {capabilities.length > 0 && (
        <p className="mt-5 text-[13px] text-zinc-500">
          {capabilities.join(' · ')}
        </p>
      )}

      {model.notes && (
        <p className="mt-7 max-w-2xl border-l-2 border-zinc-200 pl-4 text-sm leading-6 text-zinc-600">
          {model.notes}
        </p>
      )}

      <SpecBlock title="Architecture" rows={architecture} />
      <SpecBlock title="Specifications" rows={specs} />

      {leaderboard.length > 0 && (
        <>
          <h2 className="mt-12 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
            Leaderboard standings
          </h2>
          <ul className="mt-4 divide-y divide-zinc-100 border-t border-zinc-200">
            {leaderboard.slice(0, 12).map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <span className="min-w-0 truncate text-sm text-zinc-700">
                  {entry.benchmarkName}
                </span>
                <span className="shrink-0 text-sm text-zinc-900">
                  <span className="font-semibold">#{entry.rank}</span>
                  <span className="ml-2 tabular-nums text-zinc-600">
                    {formatScore(entry.score)}
                    <span className="ml-1 text-xs text-zinc-400">
                      {formatUnit(entry.scoreUnit)}
                    </span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="mt-12 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
        Benchmark results
      </h2>
      {results.length > 0 ? (
        <ResultsTable results={results} />
      ) : (
        <p className="mt-4 text-sm leading-6 text-zinc-500">
          No validated benchmark results are recorded for this model in the research database
          {leaderboard.length > 0 ? ' — see the leaderboard standings above.' : '.'}
        </p>
      )}
    </section>
  )
}

function SpecBlock({ title, rows }: { title: string; rows: Array<[string, ReactNode]> }) {
  return (
    <>
      <h2 className="mt-12 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
        {title}
      </h2>
      <dl className="mt-3 divide-y divide-zinc-100 border-t border-zinc-200">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[150px_1fr] gap-4 py-3 sm:grid-cols-[220px_1fr]"
          >
            <dt className="text-sm text-zinc-500">{label}</dt>
            <dd className="text-sm font-medium text-zinc-900">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function ResultsTable({ results }: { results: ModelResult[] }) {
  const [query, setQuery] = useState('')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return results
    return results.filter(
      (r) =>
        r.benchmarkName.toLowerCase().includes(q) ||
        r.metricName.toLowerCase().includes(q) ||
        (r.subsetId ?? '').toLowerCase().includes(q) ||
        (r.evalOrg ?? '').toLowerCase().includes(q)
    )
  }, [results, query])

  return (
    <div className="mt-4">
      <div className="relative mb-4 w-full max-w-xs">
        <Search
          size={14}
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Filter ${results.length} results`}
          aria-label="Filter benchmark results"
          className="h-9 w-full rounded-md border border-zinc-200 bg-white pl-8 pr-3 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400"
        />
      </div>
      <div className="max-h-[520px] overflow-y-auto rounded-xl border border-zinc-200 [scrollbar-color:#d4d4d8_transparent] [scrollbar-width:thin]">
        <Table className="min-w-[720px]">
          <TableHeader className="sticky top-0 z-10 bg-white">
            <TableRow className="border-zinc-200 hover:bg-transparent">
              {['Benchmark', 'Metric', 'Score', 'Evaluated by', 'Date', 'Source'].map((h, i) => (
                <TableHead
                  key={h}
                  className={`h-10 border-b border-zinc-200 bg-white px-3 text-xs font-medium uppercase tracking-wider text-zinc-500 ${
                    i === 2 ? 'text-right' : ''
                  }`}
                >
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((r) => (
              <TableRow key={r.id} className="border-zinc-100">
                <TableCell className="px-3 py-2.5">
                  <span className="font-medium text-zinc-900">{r.benchmarkName}</span>
                  {r.subsetId && (
                    <span className="ml-1.5 text-xs text-zinc-400">({r.subsetId})</span>
                  )}
                </TableCell>
                <TableCell className="px-3 py-2.5 text-zinc-600">{r.metricName}</TableCell>
                <TableCell className="px-3 py-2.5 text-right font-semibold tabular-nums text-zinc-900">
                  {formatScore(r.score)}
                  {r.scoreUnit && (
                    <span className="ml-1 text-xs font-normal text-zinc-400">
                      {formatUnit(r.scoreUnit)}
                    </span>
                  )}
                </TableCell>
                <TableCell className="max-w-[220px] truncate px-3 py-2.5 text-zinc-600">
                  {r.evalOrg ?? '—'}
                </TableCell>
                <TableCell className="whitespace-nowrap px-3 py-2.5 text-zinc-600">
                  {r.evalDate ? formatDate(r.evalDate) : '—'}
                </TableCell>
                <TableCell className="px-3 py-2.5">
                  {r.sourceUrl ? (
                    <a
                      href={r.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-zinc-500 underline underline-offset-2 transition-colors hover:text-zinc-900"
                    >
                      link
                    </a>
                  ) : (
                    '—'
                  )}
                </TableCell>
              </TableRow>
            ))}
            {visible.length === 0 && (
              <TableRow className="border-zinc-100">
                <TableCell colSpan={6} className="px-3 py-10 text-center text-sm text-zinc-500">
                  No results match your filter.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

export function ModelDetailSkeleton() {
  return (
    <section className="mx-auto max-w-4xl px-6 py-12">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="mt-8 h-10 w-64" />
      <Skeleton className="mt-4 h-4 w-52" />
      <Skeleton className="mt-8 h-4 w-full max-w-xl" />
      <Skeleton className="mt-3 h-4 w-4/5 max-w-lg" />
      <Skeleton className="mt-10 h-3 w-28" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-full max-w-xl" />
        ))}
      </div>
    </section>
  )
}
