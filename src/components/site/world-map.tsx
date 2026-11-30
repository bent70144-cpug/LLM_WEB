'use client'

import { useMemo, useState } from 'react'
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'
import type { Topology } from 'topojson-specification'
import worldTopo from 'world-atlas/countries-110m.json'
import { X } from 'lucide-react'
import { formatContext } from '@/lib/format'
import type { ModelSummary } from '@/lib/types'

const WIDTH = 960
const HEIGHT = 470

type NamedCollection = FeatureCollection<Geometry, { name: string }>
type MapCountry = {
  code: string
  name: string
  mapName: string
  lat: number
  lng: number
  models: ModelSummary[]
}

export function WorldMap({
  models,
  initialCountry,
  onOpenModel,
}: {
  models: ModelSummary[]
  initialCountry: string | null
  onOpenModel: (modelId: string) => void
}) {
  const land = useMemo(() => {
    const topo = worldTopo as unknown as Topology
    const collection = feature(topo, topo.objects.countries) as unknown as NamedCollection
    return collection.features.filter((f) => f.properties?.name !== 'Antarctica')
  }, [])

  const projection = useMemo(
    () =>
      geoNaturalEarth1().fitExtent(
        [
          [4, 4],
          [WIDTH - 4, HEIGHT - 4],
        ],
        { type: 'FeatureCollection', features: land } as NamedCollection
      ),
    [land]
  )

  const path = useMemo(() => geoPath(projection), [projection])

  const countries = useMemo(() => {
    const byCode = new Map<string, MapCountry>()
    for (const m of models) {
      let entry = byCode.get(m.country.code)
      if (!entry) {
        entry = { ...m.country, models: [] }
        byCode.set(m.country.code, entry)
      }
      entry.models.push(m)
    }
    const list = Array.from(byCode.values())
    for (const c of list) c.models.sort((a, b) => a.name.localeCompare(b.name))
    return list.sort((a, b) => b.models.length - a.models.length)
  }, [models])

  const byMapName = useMemo(() => new Map(countries.map((c) => [c.mapName, c])), [countries])

  const markerPositions = useMemo(() => {
    const items = countries.map((c) => {
      const pos = projection([c.lng, c.lat])
      return {
        code: c.code,
        x: pos?.[0] ?? 0,
        y: pos?.[1] ?? 0,
        r: 8 + Math.min(c.models.length, 8),
      }
    })
    // Deterministic repulsion so nearby markers (e.g. UK/France) never overlap.
    for (let iter = 0; iter < 60; iter++) {
      let moved = false
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i]
          const b = items[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const dist = Math.hypot(dx, dy) || 0.001
          const min = a.r + b.r + 8
          if (dist < min) {
            const push = (min - dist) / 2
            const ux = dx / dist
            const uy = dy / dist
            a.x -= ux * push
            a.y -= uy * push
            b.x += ux * push
            b.y += uy * push
            moved = true
          }
        }
      }
      if (!moved) break
    }
    for (const it of items) {
      it.x = Math.min(Math.max(it.x, it.r + 2), WIDTH - it.r - 2)
      it.y = Math.min(Math.max(it.y, it.r + 2), HEIGHT - it.r - 2)
    }
    return new Map(items.map((it) => [it.code, it]))
  }, [countries, projection])

  const [selected, setSelected] = useState<string | null>(initialCountry)
  const [hoverMapName, setHoverMapName] = useState<string | null>(null)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; label: string } | null>(null)

  const selectedCountry = selected ? (countries.find((c) => c.code === selected) ?? null) : null

  const fillFor = (mapName: string) => {
    if (selectedCountry?.mapName === mapName) return '#a1a1aa'
    if (hoverMapName === mapName) return '#d4d4d8'
    if (byMapName.has(mapName)) return '#e4e4e7'
    return '#f4f4f5'
  }

  const toggleCountry = (code: string) => {
    setSelected((current) => (current === code ? null : code))
  }

  return (
    <div>
      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="min-w-0 flex-1">
          <div className="w-full overflow-x-auto [scrollbar-color:#d4d4d8_transparent] [scrollbar-width:thin]">
            <svg
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              role="img"
              aria-label="World map with markers showing countries that build large language models"
              className="h-auto w-full min-w-[560px] select-none"
            >
            <rect
              x={0}
              y={0}
              width={WIDTH}
              height={HEIGHT}
              fill="transparent"
              aria-hidden
              onClick={() => setSelected(null)}
            />
            {land.map((f, i) => {
              const name = f.properties?.name ?? ''
              const country = byMapName.get(name)
              return (
                <path
                  key={f.id !== undefined ? String(f.id) : `${name}-${i}`}
                  d={path(f) ?? undefined}
                  fill={fillFor(name)}
                  stroke="#ffffff"
                  strokeWidth={0.6}
                  className={country ? 'cursor-pointer transition-colors' : undefined}
                  pointerEvents={country ? undefined : 'none'}
                  onClick={country ? () => toggleCountry(country.code) : undefined}
                  onMouseEnter={country ? () => setHoverMapName(name) : undefined}
                  onMouseLeave={country ? () => setHoverMapName(null) : undefined}
                />
              )
            })}
            {countries.map((c) => {
              const marker = markerPositions.get(c.code)
              if (!marker) return null
              const { x, y, r } = marker
              const count = c.models.length
              const isSelected = selected === c.code
              return (
                <g
                  key={c.code}
                  className="cursor-pointer"
                  onClick={() => toggleCountry(c.code)}
                  onMouseEnter={() =>
                    setTooltip({
                      x,
                      y,
                      label: `${c.name} · ${count} ${count === 1 ? 'model' : 'models'}`,
                    })
                  }
                  onMouseLeave={() => setTooltip(null)}
                >
                  {isSelected && (
                    <circle cx={x} cy={y} r={r + 4.5} fill="none" stroke="#18181b" strokeWidth={1.5} />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={r}
                    fill={hoverMapName === c.mapName ? '#000000' : '#18181b'}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                  <text
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={r >= 13 ? 11 : 10}
                    fontWeight={600}
                    fill="#ffffff"
                    pointerEvents="none"
                  >
                    {count}
                  </text>
                </g>
              )
            })}
            {tooltip &&
              (() => {
                const w = tooltip.label.length * 6.6 + 20
                const x = Math.min(Math.max(tooltip.x, w / 2 + 6), WIDTH - w / 2 - 6)
                return (
                  <g pointerEvents="none" transform={`translate(${x}, ${tooltip.y})`}>
                    <rect x={-w / 2} y={-46} width={w} height={26} rx={6} fill="#18181b" />
                    <text y={-33} textAnchor="middle" fontSize={11.5} fill="#fafafa">
                      {tooltip.label}
                    </text>
                  </g>
                )
              })()}
          </svg>
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            Marker size reflects the number of tracked models. Click a marker to list that
            country&rsquo;s models.
          </p>
        </div>

        {selectedCountry && (
          <aside className="shrink-0 rounded-xl border border-zinc-200 p-5 lg:w-80" aria-live="polite">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight">{selectedCountry.name}</h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {selectedCountry.models.length}{' '}
                  {selectedCountry.models.length === 1 ? 'model' : 'models'} tracked
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Clear country selection"
                className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X size={15} aria-hidden />
              </button>
            </div>
            <ul className="mt-4 max-h-[420px] divide-y divide-zinc-100 overflow-y-auto [scrollbar-color:#d4d4d8_transparent] [scrollbar-width:thin]">
              {selectedCountry.models.map((m) => (
                <li key={m.modelId}>
                  <button
                    type="button"
                    onClick={() => onOpenModel(m.modelId)}
                    className="group flex w-full items-center justify-between gap-3 py-2.5 text-left"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-zinc-900 underline-offset-2 group-hover:underline">
                        {m.name}
                      </span>
                      <span className="block truncate text-xs text-zinc-500">
                        {m.releaseYear ? `${m.developer} · ${m.releaseYear}` : m.developer}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-zinc-400">
                      {m.contextWindow ? formatContext(m.contextWindow) : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </div>
  )
}
