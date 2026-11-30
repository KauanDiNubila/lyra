import { describe, expect, it } from 'vitest'
import { createMockFetch } from './mockApi.ts'
import { MOCK_FOODS, MOCK_PLAN } from './mockDiary.ts'

const emptyState = { signedIn: true, weights: [], foods: MOCK_FOODS, plan: MOCK_PLAN, entries: [] }

describe('createMockFetch', () => {
  it('records, lists and deletes weights', async () => {
    const mockFetch = createMockFetch({ ...emptyState })

    await mockFetch('/api/weights/2026-11-30', { method: 'PUT', body: JSON.stringify({ kilograms: 80 }) })
    expect(await (await mockFetch('/api/weights')).json()).toEqual([{ date: '2026-11-30', kilograms: 80 }])

    expect((await mockFetch('/api/weights/2026-11-30', { method: 'DELETE' })).status).toBe(204)
    expect(await (await mockFetch('/api/weights')).json()).toEqual([])
  })

  it('answers 401 after signing out', async () => {
    const mockFetch = createMockFetch({ ...emptyState })

    await mockFetch('/api/logout', { method: 'POST' })

    expect((await mockFetch('/api/me')).status).toBe(401)
  })
})

describe('the mock diary', () => {
  it('fills a day from the plan and tells each origin apart', async () => {
    const mockFetch = createMockFetch({ ...emptyState, entries: [] })

    const day = await (await mockFetch('/api/diary/2026-11-30/plan', { method: 'POST' })).json()
    expect(day.meals.map((meal: { name: string }) => meal.name)).toEqual(['Café da manhã', 'Almoço', 'Lanche', 'Jantar'])
    const rice = day.meals[1].entries[0]

    const adjusted = await (await mockFetch(`/api/diary/entries/${rice.id}`, { method: 'PATCH', body: JSON.stringify({ quantity: { amount: 200, unit: 'GRAM' } }) })).json()
    expect(adjusted.origin).toBe('ADJUSTED')
    expect((await mockFetch(`/api/diary/entries/${rice.id}`, { method: 'DELETE' })).status).toBe(400)
  })

  it('answers 404 when there is no plan to fill from', async () => {
    const mockFetch = createMockFetch({ ...emptyState, plan: null, entries: [] })

    expect((await mockFetch('/api/diary/2026-11-30/plan', { method: 'POST' })).status).toBe(404)
  })
})
