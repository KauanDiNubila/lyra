import { describe, expect, it } from 'vitest'
import { createMockFetch } from './mockApi.ts'

describe('createMockFetch', () => {
  it('records, lists and deletes weights', async () => {
    const mockFetch = createMockFetch({ signedIn: true, weights: [] })

    await mockFetch('/api/weights/2026-11-30', { method: 'PUT', body: JSON.stringify({ kilograms: 80 }) })
    expect(await (await mockFetch('/api/weights')).json()).toEqual([{ date: '2026-11-30', kilograms: 80 }])

    expect((await mockFetch('/api/weights/2026-11-30', { method: 'DELETE' })).status).toBe(204)
    expect(await (await mockFetch('/api/weights')).json()).toEqual([])
  })

  it('answers 401 after signing out', async () => {
    const mockFetch = createMockFetch({ signedIn: true, weights: [] })

    await mockFetch('/api/logout', { method: 'POST' })

    expect((await mockFetch('/api/me')).status).toBe(401)
  })
})
