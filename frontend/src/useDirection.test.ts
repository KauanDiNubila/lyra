import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useDirection } from './useDirection.ts'

describe('useDirection', () => {
  it('has no direction on the first render', () => {
    const { result } = renderHook(() => useDirection(2))

    expect(result.current).toBeNull()
  })

  it('says next when the rank goes up and previous when it goes down, and keeps it while the rank stays', () => {
    const { result, rerender } = renderHook(({ rank }) => useDirection(rank), { initialProps: { rank: 0 } })

    rerender({ rank: 2 })
    expect(result.current).toBe('next')

    rerender({ rank: 2 })
    expect(result.current).toBe('next')

    rerender({ rank: 1 })
    expect(result.current).toBe('previous')
  })
})
