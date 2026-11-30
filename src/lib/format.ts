export function formatContext(tokens: number): string {
  if (tokens >= 1_000_000) {
    const millions = tokens / 1_000_000
    return `${millions >= 10 ? Math.round(millions) : Math.round(millions * 10) / 10}M`
  }
  if (tokens >= 1_000) {
    return `${Math.round(tokens / 1_000)}K`
  }
  return `${tokens}`
}

export function formatScore(score: number): string {
  if (Number.isInteger(score)) return score.toString()
  return Number(score.toFixed(2)).toString()
}

/** Compact unit label, e.g. 'percent' -> '%' */
export function formatUnit(unit: string | null | undefined): string {
  if (!unit) return ''
  const u = unit.trim()
  if (u === '%' || u.toLowerCase() === 'percent') return '%'
  if (u.toLowerCase().startsWith('percent')) return '%'
  if (u.startsWith('points (')) return `pts ${u.slice(7)}`
  if (u === 'points') return 'pts'
  return u
}

export function formatPrice(value: number | null | undefined): string | null {
  if (value === null || value === undefined) return null
  return `$${value.toFixed(2)}`
}

export function formatDate(date: string | null | undefined): string {
  if (!date) return '—'
  const parts = date.split('-')
  if (parts.length === 1) return parts[0]
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ]
  const monthIndex = Number(parts[1]) - 1
  if (Number.isNaN(monthIndex) || monthIndex < 0 || monthIndex > 11) return date
  if (parts.length === 2) return `${months[monthIndex]} ${parts[0]}`
  const day = Number(parts[2])
  return Number.isNaN(day) ? date : `${months[monthIndex]} ${day}, ${parts[0]}`
}

const CAPABILITY_LABELS: Record<string, string> = {
  text_generation: 'Text generation',
  reasoning: 'Reasoning',
  math: 'Math',
  coding: 'Coding',
  vision_input: 'Image input',
  image_generation: 'Image generation',
  audio_input: 'Audio input',
  audio_output: 'Audio output',
  video_input: 'Video input',
  video_generation: 'Video generation',
  tool_calling: 'Tool calling',
  structured_output: 'Structured output',
  web_search: 'Web search',
  agentic: 'Agentic',
  long_context: 'Long context',
}

export function formatCapabilities(capabilities: string | null | undefined): string[] {
  if (!capabilities) return []
  return capabilities
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => CAPABILITY_LABELS[c] ?? c.replace(/_/g, ' '))
}
