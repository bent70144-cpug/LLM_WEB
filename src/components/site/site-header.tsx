'use client'

import type { Route } from '@/lib/route'

const NAV_ITEMS: Array<{ href: string; label: string; active: (route: Route) => boolean }> = [
  { href: '#/', label: 'Models', active: (r) => r.name === 'home' || r.name === 'model' },
  { href: '#/map', label: 'Model Map', active: (r) => r.name === 'map' },
  { href: '#/about', label: 'About Us', active: (r) => r.name === 'about' },
]

export function SiteHeader({ route }: { route: Route }) {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <a href="#/" className="flex items-center gap-2" aria-label="LLMBench home">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-zinc-900" />
          <span className="text-[15px] font-semibold tracking-tight">LLMBench</span>
        </a>
        <nav aria-label="Main navigation" className="flex items-center gap-5 sm:gap-7">
          {NAV_ITEMS.map((item) => {
            const active = item.active(route)
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap text-sm ${
                  active
                    ? 'font-medium text-zinc-900'
                    : 'text-zinc-500 transition-colors hover:text-zinc-900'
                }`}
              >
                {item.label}
              </a>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
