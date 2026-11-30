const listeners = new Set<EventListenerOrEventListenerObject>()
let systemDark = false

function notify(listener: EventListenerOrEventListenerObject) {
  const event = new Event('change')
  if (typeof listener === 'function') listener(event)
  else listener.handleEvent(event)
}

export function installFakeMatchMedia() {
  window.matchMedia = (query: string) =>
    ({
      get matches() {
        return query === '(prefers-color-scheme: dark)' && systemDark
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => listeners.add(listener),
      removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => listeners.delete(listener),
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}

export function setSystemDark(dark: boolean) {
  systemDark = dark
  listeners.forEach(notify)
}

export function systemListenerCount(): number {
  return listeners.size
}

export function resetSystemTheme() {
  systemDark = false
}
