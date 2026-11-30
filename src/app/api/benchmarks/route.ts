import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { BenchmarkSummary } from '@/lib/types'

export async function GET() {
  try {
    const benchmarks = await db.benchmark.findMany({
      select: {
        benchmarkId: true,
        name: true,
        category: true,
        subcategory: true,
        firstPublished: true,
        primaryMetric: true,
        scoreUnit: true,
        _count: { select: { leaderboard: true } },
      },
      orderBy: { name: 'asc' },
    })

    const payload: BenchmarkSummary[] = benchmarks.map((b) => ({
      benchmarkId: b.benchmarkId,
      name: b.name,
      category: b.category,
      subcategory: b.subcategory,
      firstPublished: b.firstPublished,
      primaryMetric: b.primaryMetric,
      scoreUnit: b.scoreUnit,
      leaderboardRowCount: b._count.leaderboard,
    }))

    return NextResponse.json({ benchmarks: payload })
  } catch (error) {
    console.error('Failed to load benchmarks', error)
    return NextResponse.json({ error: 'Failed to load benchmarks' }, { status: 500 })
  }
}
