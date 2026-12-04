const RELOADED_AT_KEY = 'lyra:preload-reloaded-at'
const RELOAD_GUARD_MS = 10_000

export function reloadOnceOnPreloadError(event: Event, reload: () => void) {
  const reloadedAt = Number(sessionStorage.getItem(RELOADED_AT_KEY))
  if (Date.now() - reloadedAt < RELOAD_GUARD_MS) return
  sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()))
  event.preventDefault()
  reload()
}
