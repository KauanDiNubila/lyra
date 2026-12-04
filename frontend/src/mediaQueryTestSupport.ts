import { DARK_QUERY as DARK } from './theme.ts'
import { DESKTOP_QUERY as DESKTOP, WIDE_QUERY as WIDE } from './useIsDesktop.ts'

const listeners = new Map<string, Set<EventListenerOrEventListenerObject>>()
const matching = new Map<string, boolean>()

function notify(query: string) {
  const event = new Event('change')
  listeners.get(query)?.forEach((listener) => {
    if (typeof listener === 'function') listener(event)
    else listener.handleEvent(event)
  })
}

function listenersOf(query: string): Set<EventListenerOrEventListenerObject> {
  const existing = listeners.get(query)
  if (existing) return existing
  const created = new Set<EventListenerOrEventListenerObject>()
  listeners.set(query, created)
  return created
}

export function installFakeMatchMedia() {
  window.matchMedia = (query: string) =>
    ({
      get matches() {
        return matching.get(query) ?? false
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => listenersOf(query).add(listener),
      removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => listenersOf(query).delete(listener),
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}

export function setSystemDark(dark: boolean) {
  matching.set(DARK, dark)
  notify(DARK)
}

export function setDesktop(desktop: boolean) {
  matching.set(DESKTOP, desktop)
  notify(DESKTOP)
}

export function setWide(wide: boolean) {
  matching.set(DESKTOP, wide || (matching.get(DESKTOP) ?? false))
  matching.set(WIDE, wide)
  notify(DESKTOP)
  notify(WIDE)
}

export function systemListenerCount(): number {
  return listenersOf(DARK).size
}

export function resetMediaQueries() {
  matching.clear()
}
