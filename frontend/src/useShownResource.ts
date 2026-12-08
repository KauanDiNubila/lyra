import { useState } from 'react'
import type { Resource } from './useAsyncResource.ts'
import type { Direction } from './useDirection.ts'

export type Shown<T> = { data: T; key: string; direction: Direction | null }

function directionBetween<T>(shown: Shown<T> | null, key: string): Direction | null {
  if (shown === null) return null
  if (shown.key === key) return shown.direction
  return key < shown.key ? 'previous' : 'next'
}

export function useShownResource<T>(resource: Resource<T>, keyOf: (data: T) => string): Shown<T> | null {
  const [shown, setShown] = useState<Shown<T> | null>(null)

  if (resource.status === 'success' && resource.data !== shown?.data) {
    const key = keyOf(resource.data)
    setShown({ data: resource.data, key, direction: directionBetween(shown, key) })
  }

  return resource.status === 'error' ? null : shown
}
