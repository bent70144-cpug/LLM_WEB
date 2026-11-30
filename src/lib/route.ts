export type Route =
  | { name: 'home' }
  | { name: 'map'; country?: string }
  | { name: 'model'; slug: string }
  | { name: 'about' }

export function parseHash(hash: string): Route {
  const segments = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (segments[0] === 'map') {
    return { name: 'map', country: segments[1]?.toUpperCase() }
  }
  if (segments[0] === 'models' && segments[1]) {
    return { name: 'model', slug: decodeURIComponent(segments[1]) }
  }
  if (segments[0] === 'about') {
    return { name: 'about' }
  }
  return { name: 'home' }
}
