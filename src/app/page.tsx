'use client'

import { useCallback, useEffect, useState } from 'react'
import { SiteHeader } from '@/components/site/site-header'
import { SiteFooter } from '@/components/site/site-footer'
import { BenchmarkShowcase, ModelDirectory } from '@/components/site/leaderboard'
import { WorldMap } from '@/components/site/world-map'
import { ModelDetail, ModelDetailSkeleton } from '@/components/site/model-detail'
import { About } from '@/components/site/about'
import { parseHash, type Route } from '@/lib/route'
import type {
  ModelFull,
  ModelLeaderboardEntry,
  ModelResult,
  ModelSummary,
  SiteStats,
} from '@/lib/types'

type ModelsPayload = { models: ModelSummary[]; stats: SiteStats }
type ModelPayload = {
  model: ModelFull
  results: ModelResult[]
  leaderboard: ModelLeaderboardEntry[]
}
type DetailState = { slug: string; payload: ModelPayload | null; failed: boolean }

export default function Page() {
  const [route, setRoute] = useState<Route>({ name: 'home' })
  const [modelsData, setModelsData] = useState<ModelsPayload | null>(null)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [detailState, setDetailState] = useState<DetailState | null>(null)

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash(window.location.hash))
    onHashChange()
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch('/api/models')
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
        return res.json() as Promise<ModelsPayload>
      })
      .then((data) => {
        if (!cancelled) {
          setModelsData(data)
          setFailed(false)
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const detailSlug = route.name === 'model' ? route.slug : null

  useEffect(() => {
    if (detailSlug === null) return
    let cancelled = false
    fetch(`/api/models/${encodeURIComponent(detailSlug)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
        return res.json() as Promise<ModelPayload>
      })
      .then((payload) => {
        if (!cancelled) setDetailState({ slug: detailSlug, payload, failed: false })
      })
      .catch(() => {
        if (!cancelled) setDetailState({ slug: detailSlug, payload: null, failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [detailSlug])

  const detail =
    detailState && detailState.slug === detailSlug ? detailState : { slug: detailSlug, payload: null, failed: false }
  const detailPayload = detail.payload
  const detailFailed = detail.failed

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [route])

  const navigate = useCallback((hash: string) => {
    if (window.location.hash === hash) {
      setRoute(parseHash(hash))
    } else {
      window.location.hash = hash
    }
  }, [])

  const openModel = useCallback((modelId: string) => {
    navigate(`#/models/${modelId}`)
  }, [navigate])

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-900">
      <SiteHeader route={route} />
      <main className="flex-1">
        {failed ? (
          <div className="mx-auto max-w-6xl px-6 py-24 text-center">
            <p className="text-sm text-zinc-600">
              Something went wrong while loading the models.
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-5 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
            >
              Try again
            </button>
          </div>
        ) : route.name === 'home' ? (
          <>
            <ModelDirectory
              models={modelsData?.models ?? null}
              stats={modelsData?.stats ?? null}
              onOpenModel={openModel}
            />
            <BenchmarkShowcase models={modelsData?.models ?? null} onOpenModel={openModel} />
          </>
        ) : route.name === 'map' ? (
          <section className="mx-auto max-w-6xl px-6 py-12" aria-labelledby="model-map-title">
            <header className="mb-8">
              <h1 id="model-map-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Model Map
              </h1>
              <p className="mt-2 text-sm text-zinc-500">
                Language models plotted by the country they were built in or belong to.
              </p>
            </header>
            {modelsData === null ? (
              <div className="space-y-3">
                <div className="h-[380px] w-full animate-pulse rounded-xl bg-zinc-100" />
              </div>
            ) : (
              <WorldMap
                key={route.country ?? 'all'}
                models={modelsData.models}
                initialCountry={route.country ?? null}
                onOpenModel={openModel}
              />
            )}
          </section>
        ) : route.name === 'model' ? (
          detailFailed ? (
            <section className="mx-auto max-w-6xl px-6 py-24 text-center">
              <h1 className="text-lg font-semibold">Model not found</h1>
              <p className="mt-2 text-sm text-zinc-500">
                The model you are looking for does not exist in the index.
              </p>
              <a
                href="#/"
                className="mt-6 inline-flex text-sm font-medium text-zinc-900 underline underline-offset-2"
              >
                Back to all models
              </a>
            </section>
          ) : detailPayload === null ? (
            <ModelDetailSkeleton />
          ) : (
            <ModelDetail
              model={detailPayload.model}
              results={detailPayload.results}
              leaderboard={detailPayload.leaderboard}
              onOpenMap={(code) => navigate(`#/map/${code}`)}
            />
          )
        ) : (
          <About stats={modelsData?.stats ?? null} />
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
