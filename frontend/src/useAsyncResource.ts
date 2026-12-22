import { useEffect, useEffectEvent, useState } from 'react'
import { errorMessage } from './http.ts'

export type Resource<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string }

type Answer<T> = { key: string; attemptKey: string; resource: Resource<T> }

const lastData = new Map<string, unknown>()
const reloaders = new Set<() => void>()

export function clearResourceCache() {
  lastData.clear()
}

export function reloadAllResources() {
  reloaders.forEach((reload) => reload())
}

function currentResource<T>(key: string | null, attemptKey: string, answer: Answer<T> | null): Resource<T> {
  if (key === null) return { status: 'idle' }
  if (answer?.attemptKey === attemptKey) return answer.resource
  if (answer?.key === key && answer.resource.status === 'success') return answer.resource
  if (lastData.has(key)) return { status: 'success', data: lastData.get(key) as T }
  return { status: 'loading' }
}

export function useAsyncResource<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  delayMs = 0,
): { resource: Resource<T>; reload: () => void; update: (change: (data: T) => T) => void } {
  const [attempt, setAttempt] = useState(0)
  const attemptKey = `${attempt}:${key}`
  const [answer, setAnswer] = useState<Answer<T> | null>(null)
  const loadLatest = useEffectEvent(load)

  useEffect(() => {
    const reload = () => setAttempt((count) => count + 1)
    reloaders.add(reload)
    return () => {
      reloaders.delete(reload)
    }
  }, [])

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      loadLatest(controller.signal)
        .then((data) => {
          if (controller.signal.aborted) return
          lastData.set(key, data)
          setAnswer({ key, attemptKey, resource: { status: 'success', data } })
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          setAnswer({ key, attemptKey, resource: { status: 'error', message: errorMessage(error) } })
        })
    }, delayMs)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [key, attemptKey, delayMs])

  function update(change: (data: T) => T) {
    if (key === null || !lastData.has(key)) return
    const data = change(lastData.get(key) as T)
    lastData.set(key, data)
    setAnswer({ key, attemptKey, resource: { status: 'success', data } })
  }

  return { resource: currentResource(key, attemptKey, answer), update, reload: () => setAttempt((count) => count + 1) }
}
