export type Country = {
  code: string
  name: string
  mapName: string
  lat: number
  lng: number
}

export type ModelSummary = {
  modelId: string
  name: string
  family: string | null
  developer: string
  releaseDate: string | null
  releaseYear: number | null
  status: string
  openness: string
  openWeights: boolean
  license: string | null
  contextWindow: number | null
  archSummary: string | null
  country: Country
  resultCount: number
  leaderboardCount: number
}

export type SiteStats = {
  models: number
  countries: number
  benchmarks: number
  results: number
  leaderboardRows: number
}

export type ModelResult = {
  id: string
  benchmarkId: string
  benchmarkName: string
  benchmarkCategory: string | null
  metricName: string
  score: number
  scoreUnit: string | null
  subsetId: string | null
  evalOrg: string | null
  evalDate: string | null
  configuration: string | null
  sourceUrl: string | null
}

export type ModelLeaderboardEntry = {
  id: string
  rank: number
  benchmarkId: string
  benchmarkName: string
  benchmarkCategory: string | null
  score: number
  scoreUnit: string | null
  metricName: string | null
  evalDate: string | null
}

export type ModelFull = {
  modelId: string
  name: string
  family: string | null
  developer: string
  releaseDate: string | null
  releaseYear: number | null
  status: string
  openness: string
  openWeights: boolean
  license: string | null
  contextWindow: number | null
  maxOutputTokens: number | null
  archType: string | null
  archSummary: string | null
  archParams: string | null
  archActive: string | null
  archMoeExperts: number | null
  archNotes: string | null
  modalitiesIn: string | null
  modalitiesOut: string | null
  capabilities: string | null
  pricingInput: number | null
  pricingOutput: number | null
  pricingCachedInput: number | null
  speedTps: number | null
  ttftSeconds: number | null
  paperUrl: string | null
  githubUrl: string | null
  huggingfaceUrl: string | null
  notes: string | null
  country: Country
}

export type BenchmarkSummary = {
  benchmarkId: string
  name: string
  category: string | null
  subcategory: string | null
  firstPublished: string | null
  primaryMetric: string | null
  scoreUnit: string | null
  leaderboardRowCount: number
}

export type LeaderboardEntry = {
  id: string
  rank: number
  modelId: string | null
  modelName: string
  developer: string | null
  score: number
  metricName: string | null
  scoreUnit: string | null
  evalOrg: string | null
  evalDate: string | null
  sourceUrl: string | null
}
