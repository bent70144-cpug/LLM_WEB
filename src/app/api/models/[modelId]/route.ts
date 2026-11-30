import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { ModelFull, ModelLeaderboardEntry, ModelResult } from '@/lib/types'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ modelId: string }> }
) {
  try {
    const { modelId } = await params
    const decodedId = decodeURIComponent(modelId)

    const model = await db.model.findUnique({
      where: { modelId: decodedId },
      include: { country: true },
    })
    if (!model) {
      return NextResponse.json({ error: 'Model not found' }, { status: 404 })
    }

    const [resultRows, leaderboardRows] = await Promise.all([
      db.benchmarkResult.findMany({
        where: { modelId: decodedId },
        include: {
          benchmark: {
            select: { benchmarkId: true, name: true, category: true },
          },
        },
      }),
      db.leaderboardRow.findMany({
        where: { modelId: decodedId },
        include: {
          benchmark: {
            select: { benchmarkId: true, name: true, category: true },
          },
        },
      }),
    ])

    const results: ModelResult[] = resultRows
      .map((r) => ({
        id: r.id,
        benchmarkId: r.benchmark.benchmarkId,
        benchmarkName: r.benchmark.name,
        benchmarkCategory: r.benchmark.category,
        metricName: r.metricName,
        score: r.score,
        scoreUnit: r.scoreUnit,
        subsetId: r.subsetId,
        evalOrg: r.evalOrg,
        evalDate: r.evalDate,
        configuration: r.configuration,
        sourceUrl: r.sourceUrl,
      }))
      .sort(
        (a, b) =>
          a.benchmarkName.localeCompare(b.benchmarkName) ||
          (b.evalDate ?? '').localeCompare(a.evalDate ?? '')
      )

    const leaderboard: ModelLeaderboardEntry[] = leaderboardRows
      .map((r) => ({
        id: r.id,
        rank: r.rank,
        benchmarkId: r.benchmark.benchmarkId,
        benchmarkName: r.benchmark.name,
        benchmarkCategory: r.benchmark.category,
        score: r.score,
        scoreUnit: r.scoreUnit,
        metricName: r.metricName,
        evalDate: r.evalDate,
      }))
      .sort((a, b) => a.rank - b.rank || a.benchmarkName.localeCompare(b.benchmarkName))

    const { id: _id, countryId: _countryId, country, ...rest } = model

    const full: ModelFull = {
      ...rest,
      country: {
        code: country.code,
        name: country.name,
        mapName: country.mapName,
        lat: country.lat,
        lng: country.lng,
      },
    }

    return NextResponse.json({ model: full, results, leaderboard })
  } catch (error) {
    console.error('Failed to load model', error)
    return NextResponse.json({ error: 'Failed to load model' }, { status: 500 })
  }
}
