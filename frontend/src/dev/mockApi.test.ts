import { describe, expect, it } from 'vitest'
import { createMockFetch } from './mockApi.ts'
import { MOCK_FOODS } from './mockDiary.ts'
import { MOCK_PLAN } from './mockPlans.ts'

const emptyState = { signedIn: true, weights: [], foods: [...MOCK_FOODS], plans: [MOCK_PLAN], entries: [] }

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

  it('fills a past day as eaten and marks a whole meal', async () => {
    const mockFetch = createMockFetch({ ...emptyState, entries: [] })

    const eaten = await (await mockFetch('/api/diary/2026-11-29/plan?eaten=true', { method: 'POST' })).json()
    expect(eaten.eatenTotal.kcal).toBeCloseTo(eaten.total.kcal)
    const notYet = await (await mockFetch('/api/diary/2026-11-30/plan', { method: 'POST' })).json()
    expect(notYet.eatenTotal.kcal).toBe(0)

    const marked = await (
      await mockFetch('/api/diary/2026-11-30/meals/eaten', { method: 'POST', body: JSON.stringify({ mealName: 'Almoço', eaten: true }) })
    ).json()
    expect(marked.eatenTotal.kcal).toBeCloseTo(marked.meals[1].total.kcal)
    const missing = await mockFetch('/api/diary/2026-11-30/meals/eaten', { method: 'POST', body: JSON.stringify({ mealName: 'Ceia', eaten: true }) })
    expect(missing.status).toBe(404)

    const statuses = await (await mockFetch('/api/diary/days?from=2026-11-01&to=2026-11-30')).json()
    expect(statuses).toEqual([
      { date: '2026-11-29', status: 'COMPLETE' },
      { date: '2026-11-30', status: 'PARTIAL' },
    ])
  })

  it('summarizes only the logged days of a range', async () => {
    const mockFetch = createMockFetch({ ...emptyState, entries: [] })
    const full = await (await mockFetch('/api/diary/2026-11-29/plan?eaten=true', { method: 'POST' })).json()
    await mockFetch('/api/diary/2026-11-30/plan', { method: 'POST' })

    const summary = await (await mockFetch('/api/diary/summary?from=2026-11-24&to=2026-11-30')).json()

    expect(summary.loggedDays).toBe(1)
    expect(summary.plannedDays).toBe(1)
    expect(summary.eatenTotal.kcal).toBeCloseTo(full.eatenTotal.kcal)
    expect(summary.eatenAverage.kcal).toBeCloseTo(full.eatenTotal.kcal)
    expect(summary.plannedAverage.kcal).toBeCloseTo(full.plannedTotal.kcal)
    expect(summary.days.map((day: { date: string; status: string }) => [day.date, day.status])).toEqual([
      ['2026-11-29', 'COMPLETE'],
      ['2026-11-30', 'NOT_MARKED'],
    ])
  })

  it('answers 404 when there is no plan to fill from', async () => {
    const mockFetch = createMockFetch({ ...emptyState, plans: [], entries: [] })

    expect((await mockFetch('/api/diary/2026-11-30/plan', { method: 'POST' })).status).toBe(404)
  })
})

describe('the mock foods', () => {
  it('searches without accents and logs a quick entry that the next search finds', async () => {
    const mockFetch = createMockFetch({ ...emptyState, foods: [...MOCK_FOODS], entries: [] })

    const found = await (await mockFetch('/api/foods?query=feijao')).json()
    expect(found.map((food: { name: string }) => food.name)).toEqual(['Feijão carioca cozido'])

    const body = { mealName: 'Lanche', name: 'Pringles', portions: 1, macros: { kcal: 150, protein: 1, carbohydrate: 14, fat: 9 } }
    const entry = await (await mockFetch('/api/diary/2026-11-30/quick-entries', { method: 'POST', body: JSON.stringify(body) })).json()
    expect(entry.origin).toBe('EXTRA')
    expect((await (await mockFetch('/api/foods?query=pringles')).json())[0].source).toBe('CUSTOM')
  })

  it('finds a known barcode, misses an unknown one and fails on the unavailable one', async () => {
    const mockFetch = createMockFetch({ ...emptyState, foods: [...MOCK_FOODS], entries: [] })

    expect((await mockFetch('/api/foods/barcode/7896004000855')).status).toBe(200)
    expect((await mockFetch('/api/foods/barcode/12345678')).status).toBe(404)
    expect((await mockFetch('/api/foods/barcode/9999999999999')).status).toBe(503)
  })
})

describe('the mock plans', () => {
  it('creates, activates and deletes a plan, and the diary follows the active one', async () => {
    const mockFetch = createMockFetch({ ...emptyState, foods: [...MOCK_FOODS], plans: [], entries: [] })
    const request = { name: 'Novo', targets: { kcal: 1800, protein: 120, carbohydrate: 180, fat: 50 }, meals: [{ name: 'Almoço', time: null, items: [{ foodId: 'rice', quantity: { amount: 100, unit: 'GRAM' }, alternatives: [] }] }] }

    const created = await (await mockFetch('/api/plans', { method: 'POST', body: JSON.stringify(request) })).json()
    expect(created.active).toBe(false)
    expect(created.meals[0].items[0].foodName).toBe('Arroz branco cozido (tipo 1)')

    await mockFetch(`/api/plans/${created.id}/activation`, { method: 'POST' })
    const day = await (await mockFetch('/api/diary/2026-11-30')).json()
    expect(day.targets.kcal).toBe(1800)

    expect((await mockFetch(`/api/plans/${created.id}`, { method: 'DELETE' })).status).toBe(204)
    expect(await (await mockFetch('/api/plans')).json()).toEqual([])
  })

  it('exports a plan to a file that imports back as a new inactive plan', async () => {
    const mockFetch = createMockFetch({ ...emptyState, foods: [...MOCK_FOODS], plans: [MOCK_PLAN], entries: [] })

    const file = await (await mockFetch(`/api/plans/${MOCK_PLAN.id}/export`)).json()
    expect(file.version).toBe(1)
    expect(file.meals[1].items[0].alternatives).toHaveLength(2)

    const imported = await mockFetch('/api/plans/import', { method: 'POST', body: JSON.stringify(file) })
    expect(imported.status).toBe(201)
    const plan = await imported.json()
    expect(plan.active).toBe(false)
    expect(plan.meals[1].items[0].foodId).toBe('rice')
    expect(plan.meals[1].items[0].alternatives.map((alternative: { foodId: string }) => alternative.foodId)).toEqual(['potato', 'pasta'])

    const unknown = { ...file, meals: [{ name: 'Lanche', time: null, items: [{ food: { name: 'Whey' }, quantity: { amount: 30, unit: 'GRAM' } }] }] }
    expect((await mockFetch('/api/plans/import', { method: 'POST', body: JSON.stringify(unknown) })).status).toBe(400)
    expect((await mockFetch('/api/plans/nope/export')).status).toBe(404)
  })
})
