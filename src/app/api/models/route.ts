import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { ModelSummary, SiteStats } from '@/lib/types'

export async function GET() {
  try {
    const [models, resultCounts, lbCounts, stats] = await Promise.all([
      db.model.findMany({
        include: { country: true },
        orderBy: [{ developer: 'asc' }, { name: 'asc' }],
      }),
      db.benchmarkResult.groupBy({ by: ['modelId'], _count: { modelId: true } }),
      db.leaderboardRow.groupBy({ by: ['modelId'], _count: { modelId: true } }),
      Promise.all([
        db.model.count(),
        db.country.count(),
        db.benchmark.count(),
        db.benchmarkResult.count(),
        db.leaderboardRow.count(),
      ]),
    ])

    const resultCountByModelId = new Map(
      resultCounts.map((r) => [r.modelId, r._count.modelId])
    )
    const lbCountByModelId = new Map(lbCounts.map((r) => [r.modelId, r._count.modelId]))

    const payload: ModelSummary[] = models.map((m) => ({
      modelId: m.modelId,
      name: m.name,
      family: m.family,
      developer: m.developer,
      releaseDate: m.releaseDate,
      releaseYear: m.releaseYear,
      status: m.status,
      openness: m.openness,
      openWeights: m.openWeights,
      license: m.license,
      contextWindow: m.contextWindow,
      archSummary: m.archSummary,
      country: {
        code: m.country.code,
        name: m.country.name,
        mapName: m.country.mapName,
        lat: m.country.lat,
        lng: m.country.lng,
      },
      resultCount: resultCountByModelId.get(m.modelId) ?? 0,
      leaderboardCount: lbCountByModelId.get(m.modelId) ?? 0,
    }))

    const siteStats: SiteStats = {
      models: stats[0],
      countries: stats[1],
      benchmarks: stats[2],
      results: stats[3],
      leaderboardRows: stats[4],
    }

    return NextResponse.json({ models: payload, stats: siteStats })
  } catch (error) {
    console.error('Failed to load models', error)
    return NextResponse.json({ error: 'Failed to load models' }, { status: 500 })
  }
}
