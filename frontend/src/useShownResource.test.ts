import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Resource } from './useAsyncResource.ts'
import { useShownResource } from './useShownResource.ts'

function loaded(key: string): Resource<{ key: string }> {
  return { status: 'success', data: { key } }
}

describe('useShownResource', () => {
  it('moves toward the new key, and keeps the direction when the same one is loaded again', () => {
    const { result, rerender } = renderHook((resource) => useShownResource(resource, (data) => data.key), {
      initialProps: loaded('b'),
    })
    expect(result.current?.direction).toBeNull()

    rerender(loaded('a'))
    expect(result.current?.direction).toBe('previous')

    rerender(loaded('a'))
    expect(result.current?.direction).toBe('previous')

    rerender(loaded('c'))
    expect(result.current?.direction).toBe('next')
  })

  it('keeps what is on screen while loading and drops it on error', () => {
    const { result, rerender } = renderHook((resource) => useShownResource(resource, (data) => data.key), {
      initialProps: loaded('a'),
    })

    rerender({ status: 'loading' })
    expect(result.current?.key).toBe('a')

    rerender({ status: 'error', message: 'Boom' })
    expect(result.current).toBeNull()
  })
})
