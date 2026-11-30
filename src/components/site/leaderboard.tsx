'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { formatContext, formatDate, formatScore, formatUnit } from '@/lib/format'
import type {
  BenchmarkSummary,
  LeaderboardEntry,
  ModelSummary,
  SiteStats,
} from '@/lib/types'

type SortKey = 'name' | 'developer' | 'country' | 'releaseYear' | 'contextWindow' | 'resultCount'
type WeightsFilter = 'all' | 'open' | 'closed'

const COLUMNS: Array<{ label: string; sortKey?: SortKey; className?: string }> = [
  { label: 'Model', sortKey: 'name' },
  { label: 'Developer', sortKey: 'developer' },
  { label: 'Country', sortKey: 'country' },
  { label: 'Released', sortKey: 'releaseYear' },
  { label: 'Context', sortKey: 'contextWindow' },
  { label: 'Weights' },
  { label: 'Results', sortKey: 'resultCount', className: 'text-right' },
]

function Hero({ stats }: { stats: SiteStats }) {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-12 pt-16" aria-labelledby="home-title">
      <h1 id="home-title" className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
        An independent index of LLM benchmarks.
      </h1>
      <p className="mt-4 text-sm leading-6 text-zinc-500">
        {stats.models} models from {stats.countries} countries, profiled against{' '}
        {stats.benchmarks} independent benchmarks with{' '}
        {stats.results.toLocaleString()} validated results.
      </p>
    </section>
  )
}

export function ModelDirectory({
  models,
  stats,
  onOpenModel,
}: {
  models: ModelSummary[] | null
  stats: SiteStats | null
  onOpenModel: (modelId: string) => void
}) {
  const [query, setQuery] = useState('')
  const [weights, setWeights] = useState<WeightsFilter>('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 })

  const visible = useMemo(() => {
    if (!models) return []
    const q = query.trim().toLowerCase()
    const filtered = models.filter((m) => {
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.developer.toLowerCase().includes(q) ||
        m.country.name.toLowerCase().includes(q) ||
        (m.family ?? '').toLowerCase().includes(q)
      const matchesWeights = weights === 'all' || (weights === 'open') === m.openWeights
      return matchesQuery && matchesWeights
    })
    return [...filtered].sort((a, b) => {
      if (sort.key === 'name') return a.name.localeCompare(b.name) * sort.dir
      if (sort.key === 'developer') return a.developer.localeCompare(b.developer) * sort.dir
      if (sort.key === 'country') return a.country.name.localeCompare(b.country.name) * sort.dir
      if (sort.key === 'releaseYear') {
        return ((a.releaseYear ?? 0) - (b.releaseYear ?? 0)) * sort.dir || a.name.localeCompare(b.name)
      }
      if (sort.key === 'contextWindow') {
        return ((a.contextWindow ?? 0) - (b.contextWindow ?? 0)) * sort.dir || a.name.localeCompare(b.name)
      }
      return ((a.resultCount ?? 0) - (b.resultCount ?? 0)) * sort.dir || a.name.localeCompare(b.name)
    })
  }, [models, query, weights, sort])

  const toggleSort = (key: SortKey) => {
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === 'name' || key === 'developer' || key === 'country' ? 1 : -1 }
    )
  }

  if (stats) {
    return (
      <>
        <Hero stats={stats} />
        <ModelTable
          models={models}
          visible={visible}
          query={query}
          setQuery={setQuery}
          weights={weights}
          setWeights={setWeights}
          sort={sort}
          toggleSort={toggleSort}
          onOpenModel={onOpenModel}
        />
      </>
    )
  }
  return (
    <section className="mx-auto max-w-6xl px-6 pb-16 pt-16">
      <Skeleton className="h-10 w-[420px] max-w-full" />
      <Skeleton className="mt-5 h-4 w-72" />
      <Skeleton className="mt-10 h-9 w-full max-w-xs" />
      <div className="mt-6 space-y-2">
        {Array.from({ length: 10 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </section>
  )
}

function ModelTable({
  models,
  visible,
  query,
  setQuery,
  weights,
  setWeights,
  sort,
  toggleSort,
  onOpenModel,
}: {
  models: ModelSummary[] | null
  visible: ModelSummary[]
  query: string
  setQuery: (q: string) => void
  weights: WeightsFilter
  setWeights: (w: WeightsFilter) => void
  sort: { key: SortKey; dir: 1 | -1 }
  toggleSort: (key: SortKey) => void
  onOpenModel: (modelId: string) => void
}) {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-16" aria-labelledby="models-title">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="models-title" className="text-lg font-semibold tracking-tight">
            Models
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            {models ? `${models.length} profiled models from the research database.` : 'Loading models…'}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search models"
              aria-label="Search models"
              className="h-9 w-full rounded-md border border-zinc-200 bg-white pl-8 pr-3 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400"
            />
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Filter by weights">
            {(['all', 'open', 'closed'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setWeights(f)}
                aria-pressed={weights === f}
                className={
                  weights === f
                    ? 'rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-medium capitalize text-white'
                    : 'rounded-full px-3 py-1.5 text-xs font-medium capitalize text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900'
                }
              >
                {f === 'open' ? 'open weights' : f}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-h-[640px] overflow-y-auto rounded-xl border border-zinc-200 [scrollbar-color:#d4d4d8_transparent] [scrollbar-width:thin]">
        <Table className="min-w-[760px] border-collapse">
          <TableHeader className="sticky top-0 z-10 bg-white">
            <TableRow className="border-zinc-200 hover:bg-transparent">
              {COLUMNS.map((col) => {
                const active = col.sortKey !== undefined && sort.key === col.sortKey
                return (
                  <TableHead
                    key={col.label}
                    className={`h-11 whitespace-nowrap border-b border-zinc-200 bg-white px-3 text-xs font-medium uppercase tracking-wider text-zinc-500 ${
                      col.className ?? ''
                    }`}
                    aria-sort={
                      col.sortKey !== undefined && active
                        ? sort.dir === 1
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                  >
                    {col.sortKey === undefined ? (
                      col.label
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.sortKey as SortKey)}
                        className={`inline-flex items-center gap-1 ${
                          active ? 'text-zinc-900' : 'transition-colors hover:text-zinc-900'
                        }`}
                      >
                        {col.label}
                        {active ? (
                          sort.dir === 1 ? (
                            <ArrowUp size={12} aria-hidden />
                          ) : (
                            <ArrowDown size={12} aria-hidden />
                          )
                        ) : (
                          <ArrowUpDown size={12} aria-hidden className="text-zinc-300" />
                        )}
                      </button>
                    )}
                  </TableHead>
                )
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {models === null ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i} className="border-zinc-100">
                  <TableCell colSpan={7} className="px-3 py-3.5">
                    <Skeleton className="h-4 w-[60%]" />
                  </TableCell>
                </TableRow>
              ))
            ) : visible.length === 0 ? (
              <TableRow className="border-zinc-100 hover:bg-transparent">
                <TableCell colSpan={7} className="px-3 py-16 text-center text-sm text-zinc-500">
                  No models match your filters.
                </TableCell>
              </TableRow>
            ) : (
              visible.map((m) => (
                <TableRow
                  key={m.modelId}
                  onClick={() => onOpenModel(m.modelId)}
                  className="cursor-pointer border-zinc-100 transition-colors hover:bg-zinc-50"
                >
                  <TableCell className="max-w-[320px] px-3 py-3">
                    <a
                      href={`#/models/${m.modelId}`}
                      onClick={(e) => e.stopPropagation()}
                      className="block truncate font-medium text-zinc-900 underline-offset-2 hover:underline"
                    >
                      {m.name}
                    </a>
                    {m.status === 'deprecated' && (
                      <span className="ml-2 rounded-full border border-zinc-200 px-1.5 py-0.5 align-middle text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                        deprecated
                      </span>
                    )}
                    {m.status === 'preview' && (
                      <span className="ml-2 rounded-full border border-zinc-200 px-1.5 py-0.5 align-middle text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                        preview
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate px-3 py-3 text-zinc-600">
                    {m.developer}
                  </TableCell>
                  <TableCell className="max-w-[150px] truncate px-3 py-3 text-zinc-600">
                    {m.country.name}
                  </TableCell>
                  <TableCell className="px-3 py-3 tabular-nums text-zinc-600">
                    {m.releaseYear ?? '—'}
                  </TableCell>
                  <TableCell className="px-3 py-3 tabular-nums text-zinc-600">
                    {m.contextWindow ? formatContext(m.contextWindow) : '—'}
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className={m.openWeights ? 'text-zinc-900' : 'text-zinc-400'}>
                      {m.openWeights ? 'Open' : 'Closed'}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3 text-right tabular-nums text-zinc-600">
                    {m.resultCount > 0 ? m.resultCount : '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-xs text-zinc-400">
        Each row links to the model&rsquo;s full profile: architecture, context window, pricing, and
        every validated benchmark result.
      </p>
      <p className="mt-1 text-xs text-zinc-400 sm:hidden">
        Swipe the table sideways to see all columns.
      </p>
    </section>
  )
}

const DEFAULT_BENCHMARK = 'gpqa_diamond'

/** Compact label for the benchmark dropdown, e.g. 'GPQA Diamond' instead of the full subtitle form. */
function shortBenchmarkName(name: string): string {
  const paren = name.indexOf(' (')
  const base = paren > 8 ? name.slice(0, paren) : name
  if (base.length <= 48) return base
  return `${base.slice(0, 45).trimEnd()}…`
}

export function BenchmarkShowcase({
  models,
  onOpenModel,
}: {
  models: ModelSummary[] | null
  onOpenModel: (modelId: string) => void
}) {
  const [benchmarks, setBenchmarks] = useState<BenchmarkSummary[] | null>(null)
  const [selected, setSelected] = useState<string>(DEFAULT_BENCHMARK)
  const [state, setState] = useState<{
    benchmarkId: string
    name: string
    category: string | null
    description: string | null
    rows: LeaderboardEntry[]
    failed: boolean
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/benchmarks')
      .then((res) => {
        if (!res.ok) throw new Error('Request failed')
        return res.json() as Promise<{ benchmarks: BenchmarkSummary[] }>
      })
      .then((payload) => {
        if (!cancelled) setBenchmarks(payload.benchmarks)
      })
      .catch(() => {
        if (!cancelled) setBenchmarks([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch(`/api/benchmarks/${encodeURIComponent(selected)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Request failed')
        return res.json() as Promise<{
          benchmark: {
            name: string
            category: string | null
            description: string | null
          }
          leaderboard: LeaderboardEntry[]
        }>
      })
      .then((payload) => {
        if (!cancelled) {
          setState({
            benchmarkId: selected,
            name: payload.benchmark.name,
            category: payload.benchmark.category,
            description: payload.benchmark.description,
            rows: payload.leaderboard,
            failed: false,
          })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            benchmarkId: selected,
            name: '',
            category: null,
            description: null,
            rows: [],
            failed: true,
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [selected])

  const data = state && state.benchmarkId === selected ? state : null
  const loading = data === null

  const profiledIds = useMemo(
    () => new Set((models ?? []).map((m) => m.modelId)),
    [models]
  )

  return (
    <section className="mx-auto max-w-6xl px-6 pb-16" aria-labelledby="benchmarks-title">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 id="benchmarks-title" className="text-lg font-semibold tracking-tight">
            Benchmark leaderboards
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Comparable-configuration rankings from each independent benchmark.
          </p>
        </div>
        <div className="w-full sm:w-80">
          <label htmlFor="benchmark-select" className="sr-only">
            Choose a benchmark
          </label>
          <select
            id="benchmark-select"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none transition-colors focus:border-zinc-400"
          >
            {(benchmarks ?? []).map((b) => (
              <option key={b.benchmarkId} value={b.benchmarkId}>
                {shortBenchmarkName(b.name)}
              </option>
            ))}
            {benchmarks === null && <option value={DEFAULT_BENCHMARK}>Loading…</option>}
          </select>
        </div>
      </div>

      {!loading && data && !data.failed && data.description && (
        <p className="mb-5 max-w-3xl text-sm leading-6 text-zinc-500">{data.description}</p>
      )}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : !data || data.failed || data.rows.length === 0 ? (
        <p className="py-8 text-sm text-zinc-500">No leaderboard rows available.</p>
      ) : (
        <div className="max-h-[420px] overflow-y-auto rounded-xl border border-zinc-200 [scrollbar-color:#d4d4d8_transparent] [scrollbar-width:thin]">
          <Table className="min-w-[680px]">
            <TableHeader className="sticky top-0 z-10 bg-white">
              <TableRow className="border-zinc-200 hover:bg-transparent">
                {['#', 'Model', 'Developer', 'Score', 'Evaluated', 'Source'].map((h, i) => (
                  <TableHead
                    key={h}
                    className={`h-10 border-b border-zinc-200 bg-white px-3 text-xs font-medium uppercase tracking-wider text-zinc-500 ${
                      i === 3 ? 'text-right' : ''
                    }`}
                  >
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.slice(0, 25).map((row) => (
                <TableRow key={row.id} className="border-zinc-100">
                  <TableCell className="w-10 px-3 py-3 tabular-nums text-zinc-400">
                    {row.rank}
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    {row.modelId && profiledIds.has(row.modelId) ? (
                      <button
                        type="button"
                        onClick={() => onOpenModel(row.modelId as string)}
                        className="text-left font-medium text-zinc-900 underline-offset-2 hover:underline"
                      >
                        {row.modelName}
                      </button>
                    ) : (
                      <span className="font-medium text-zinc-900">{row.modelName}</span>
                    )}
                  </TableCell>
                  <TableCell className="px-3 py-3 text-zinc-600">{row.developer ?? '—'}</TableCell>
                  <TableCell className="px-3 py-3 text-right font-semibold tabular-nums text-zinc-900">
                    {formatScore(row.score)}
                    <span className="ml-1 text-xs font-normal text-zinc-400">
                      {formatUnit(row.scoreUnit)}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3 text-zinc-600">
                    {row.evalDate ? formatDate(row.evalDate) : '—'}
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    {row.sourceUrl ? (
                      <a
                        href={row.sourceUrl}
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
            </TableBody>
          </Table>
        </div>
      )}
      <p className="mt-3 text-xs text-zinc-400">
        Rows keep each benchmark&rsquo;s original metric and configuration, exactly as published;
        results are never combined across benchmarks.
      </p>
    </section>
  )
}
