import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { clearResourceCache, useAsyncResource } from './useAsyncResource.ts'

function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((onResolve) => {
    resolve = onResolve
  })
  return { promise, resolve }
}

describe('useAsyncResource', () => {
  it('shows loading on the first mount and the data once it arrives', async () => {
    const { result } = renderHook(() => useAsyncResource('weights', async () => [70]))

    expect(result.current.resource).toEqual({ status: 'loading' })
    await waitFor(() => expect(result.current.resource).toEqual({ status: 'success', data: [70] }))
  })

  it('shows the last data right away on remount and replaces it when the refetch answers', async () => {
    const first = renderHook(() => useAsyncResource('weights', async () => [70]))
    await waitFor(() => expect(first.result.current.resource.status).toBe('success'))
    first.unmount()
    const refetch = deferred<number[]>()
    const load = vi.fn(() => refetch.promise)

    const second = renderHook(() => useAsyncResource('weights', load))

    expect(second.result.current.resource).toEqual({ status: 'success', data: [70] })
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1))
    await act(async () => refetch.resolve([71]))
    expect(second.result.current.resource).toEqual({ status: 'success', data: [71] })
  })

  it('shows the error when the refetch behind cached data fails', async () => {
    const first = renderHook(() => useAsyncResource('weights', async () => [70]))
    await waitFor(() => expect(first.result.current.resource.status).toBe('success'))
    first.unmount()

    const second = renderHook(() => useAsyncResource('weights', () => Promise.reject(new Error('Sem conexão'))))

    await waitFor(() => expect(second.result.current.resource).toEqual({ status: 'error', message: 'Sem conexão' }))
  })

  it('changes the data in place and keeps it for the next mount', async () => {
    const first = renderHook(() => useAsyncResource('weights', async () => [70]))
    await waitFor(() => expect(first.result.current.resource.status).toBe('success'))

    act(() => first.result.current.update((weights) => [...weights, 71]))

    expect(first.result.current.resource).toEqual({ status: 'success', data: [70, 71] })
    first.unmount()
    const second = renderHook(() => useAsyncResource('weights', () => new Promise<number[]>(() => {})))
    expect(second.result.current.resource).toEqual({ status: 'success', data: [70, 71] })
  })

  it('has nothing to change before the first data arrives', () => {
    const { result } = renderHook(() => useAsyncResource('weights', () => new Promise<number[]>(() => {})))

    act(() => result.current.update((weights) => [...weights, 71]))

    expect(result.current.resource).toEqual({ status: 'loading' })
  })

  it('does not share data between keys', async () => {
    const first = renderHook(() => useAsyncResource('weights', async () => [70]))
    await waitFor(() => expect(first.result.current.resource.status).toBe('success'))
    first.unmount()

    const other = renderHook(() => useAsyncResource('plans', () => new Promise<number[]>(() => {})))

    expect(other.result.current.resource).toEqual({ status: 'loading' })
  })

  it('forgets the data once the cache is cleared', async () => {
    const first = renderHook(() => useAsyncResource('weights', async () => [70]))
    await waitFor(() => expect(first.result.current.resource.status).toBe('success'))
    first.unmount()
    clearResourceCache()

    const second = renderHook(() => useAsyncResource('weights', () => new Promise<number[]>(() => {})))

    expect(second.result.current.resource).toEqual({ status: 'loading' })
  })
})
