import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { LeaderboardEntry } from '@/lib/types'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ benchmarkId: string }> }
) {
  try {
    const { benchmarkId } = await params
    const decodedId = decodeURIComponent(benchmarkId)

    const benchmark = await db.benchmark.findUnique({
      where: { benchmarkId: decodedId },
    })
    if (!benchmark) {
      return NextResponse.json({ error: 'Benchmark not found' }, { status: 404 })
    }

    const rows = await db.leaderboardRow.findMany({
      where: { benchmarkRefId: benchmark.id },
      orderBy: { rank: 'asc' },
      take: 60,
    })

    const leaderboard: LeaderboardEntry[] = rows.map((r) => ({
      id: r.id,
      rank: r.rank,
      modelId: r.modelId,
      modelName: r.modelName,
      developer: r.developer,
      score: r.score,
      metricName: r.metricName,
      scoreUnit: r.scoreUnit,
      evalOrg: r.evalOrg,
      evalDate: r.evalDate,
      sourceUrl: r.sourceUrl,
    }))

    return NextResponse.json({ benchmark, leaderboard })
  } catch (error) {
    console.error('Failed to load benchmark', error)
    return NextResponse.json({ error: 'Failed to load benchmark' }, { status: 500 })
  }
}
