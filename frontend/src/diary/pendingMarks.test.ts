import { beforeEach, describe, expect, it, vi } from 'vitest'
import { writeOrQueue } from '../offline/pendingWrites.ts'
import { fetchMock } from '../session/testSupport.ts'
import { withPendingMarks } from './pendingMarks.ts'
import { planDay } from './testSupport.ts'

function offline() {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('withPendingMarks', () => {
  it('shows the queued marks of the day and counts them as eaten', async () => {
    offline()
    await writeOrQueue({ kind: 'entry-eaten', date: '2026-11-19', entryId: 'adjusted-rice', eaten: true })
    await writeOrQueue({ kind: 'meal-eaten', date: '2026-11-19', mealName: 'Lanche', eaten: false })

    const day = withPendingMarks(planDay)

    expect(day.meals[0].entries[0].eaten).toBe(true)
    expect(day.meals[0].eatenTotal.kcal).toBe(320)
    expect(day.meals[2].entries[0].eaten).toBe(false)
    expect(day.eatenTotal.kcal).toBe(510)
    expect(day.status).toBe('PARTIAL')
  })

  it('leaves another day as the server sent it', async () => {
    offline()
    await writeOrQueue({ kind: 'meal-eaten', date: '2026-11-20', mealName: 'Almoço', eaten: true })

    expect(withPendingMarks(planDay)).toBe(planDay)
  })
})
