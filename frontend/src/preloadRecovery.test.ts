import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reloadOnceOnPreloadError } from './preloadRecovery.ts'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 4, 9, 0))
})

afterEach(() => {
  vi.useRealTimers()
  sessionStorage.clear()
})

function preloadError() {
  return new Event('vite:preloadError', { cancelable: true })
}

describe('reloadOnceOnPreloadError', () => {
  it('reloads the page and stops the error when a chunk fails to load', () => {
    const reload = vi.fn()
    const event = preloadError()

    reloadOnceOnPreloadError(event, reload)

    expect(reload).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
  })

  it('lets the error through when the page just reloaded for the same reason', () => {
    const reload = vi.fn()
    reloadOnceOnPreloadError(preloadError(), reload)
    vi.setSystemTime(new Date(2026, 11, 4, 9, 0, 3))
    const event = preloadError()

    reloadOnceOnPreloadError(event, reload)

    expect(reload).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(false)
  })

  it('reloads again when the last reload was long ago', () => {
    const reload = vi.fn()
    reloadOnceOnPreloadError(preloadError(), reload)
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0))

    reloadOnceOnPreloadError(preloadError(), reload)

    expect(reload).toHaveBeenCalledTimes(2)
  })
})
