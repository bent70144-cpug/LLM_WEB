import { PrismaClient } from '@prisma/client'
import countries from './seed-data/countries.json'
import models from './seed-data/models.json'
import benchmarks from './seed-data/benchmarks.json'
import results from './seed-data/results.json'
import leaderboards from './seed-data/leaderboards.json'

const prisma = new PrismaClient()

type CountryRow = (typeof countries)[number]
type ModelRow = (typeof models)[number]
type BenchmarkRow = (typeof benchmarks)[number]
type ResultRow = (typeof results)[number]
type LeaderboardRow = (typeof leaderboards)[number]

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

async function main() {
  console.log('Clearing existing data…')
  await prisma.leaderboardRow.deleteMany()
  await prisma.benchmarkResult.deleteMany()
  await prisma.benchmark.deleteMany()
  await prisma.model.deleteMany()
  await prisma.country.deleteMany()

  console.log(`Seeding ${countries.length} countries…`)
  for (const c of countries as CountryRow[]) {
    await prisma.country.create({ data: c })
  }

  console.log(`Seeding ${models.length} models…`)
  const countryIdByCode = new Map(
    (await prisma.country.findMany()).map((c) => [c.code, c.id])
  )
  for (const m of models as ModelRow[]) {
    const countryId = countryIdByCode.get(m.countryCode)
    if (!countryId) throw new Error(`Unknown country code: ${m.countryCode}`)
    const { countryCode: _countryCode, ...rest } = m
    await prisma.model.create({
      data: { ...rest, contextWindow: m.contextWindow ?? null, countryId },
    })
  }

  console.log(`Seeding ${benchmarks.length} benchmarks…`)
  for (const b of benchmarks as BenchmarkRow[]) {
    await prisma.benchmark.create({ data: b })
  }
  const benchmarkRefByBenchmarkId = new Map(
    (await prisma.benchmark.findMany()).map((b) => [b.benchmarkId, b.id])
  )

  console.log(`Seeding ${results.length} benchmark results…`)
  let missingBenchmarks = 0
  const resultRows = (results as ResultRow[])
    .filter((r) => {
      const refId = benchmarkRefByBenchmarkId.get(r.benchmarkId)
      if (!refId) {
        missingBenchmarks += 1
        return false
      }
      return true
    })
    .map((r) => {
      const { benchmarkId, ...rest } = r
      return { ...rest, benchmarkRefId: benchmarkRefByBenchmarkId.get(benchmarkId)! }
    })
  for (const part of chunk(resultRows, 500)) {
    await prisma.benchmarkResult.createMany({ data: part })
  }

  console.log(`Seeding ${leaderboards.length} leaderboard rows…`)
  const leaderboardRows = (leaderboards as LeaderboardRow[])
    .filter((r) => benchmarkRefByBenchmarkId.has(r.benchmarkId))
    .map((r) => {
      const { benchmarkId, ...rest } = r
      return { ...rest, benchmarkRefId: benchmarkRefByBenchmarkId.get(benchmarkId)! }
    })
  for (const part of chunk(leaderboardRows, 500)) {
    await prisma.leaderboardRow.createMany({ data: part })
  }

  if (missingBenchmarks > 0) {
    console.warn(`Skipped ${missingBenchmarks} rows referencing unknown benchmarks`)
  }

  const counts = {
    countries: await prisma.country.count(),
    models: await prisma.model.count(),
    benchmarks: await prisma.benchmark.count(),
    results: await prisma.benchmarkResult.count(),
    leaderboardRows: await prisma.leaderboardRow.count(),
  }
  console.log('Seed complete:', counts)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
