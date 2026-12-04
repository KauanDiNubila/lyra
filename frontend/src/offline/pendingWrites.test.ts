import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, planDay } from '../diary/testSupport.ts'
import { calls, fetchMock } from '../session/testSupport.ts'
import {
  flushPendingWrites,
  forgetOfflineData,
  pendingWrites,
  withPendingMarks,
  withPendingWeights,
  writeOrQueue,
} from './pendingWrites.ts'

function offline() {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('writeOrQueue', () => {
  it('sends the write right away when the server answers', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}))

    await writeOrQueue({ kind: 'entry-eaten', date: '2026-11-19', entryId: 'adjusted-rice', eaten: true })

    expect(calls('/api/diary/entries/adjusted-rice', 'PATCH')).toHaveLength(1)
    expect(pendingWrites()).toEqual([])
  })

  it('queues the write when there is no connection', async () => {
    offline()

    await writeOrQueue({ kind: 'weight', date: '2026-11-25', kilograms: 82.4 })

    expect(pendingWrites()).toEqual([{ kind: 'weight', date: '2026-11-25', kilograms: 82.4 }])
  })

  it('lets a server error through without queueing it', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ detail: 'Peso inválido' }, 400))

    await expect(writeOrQueue({ kind: 'weight', date: '2026-11-25', kilograms: 0 })).rejects.toThrow('Peso inválido')
    expect(pendingWrites()).toEqual([])
  })

  it('keeps only the last mark of the same food, at the end of the queue', async () => {
    offline()

    await writeOrQueue({ kind: 'entry-eaten', date: '2026-11-19', entryId: 'adjusted-rice', eaten: true })
    await writeOrQueue({ kind: 'meal-eaten', date: '2026-11-19', mealName: 'Jantar', eaten: true })
    await writeOrQueue({ kind: 'entry-eaten', date: '2026-11-19', entryId: 'adjusted-rice', eaten: false })

    expect(pendingWrites()).toEqual([
      { kind: 'meal-eaten', date: '2026-11-19', mealName: 'Jantar', eaten: true },
      { kind: 'entry-eaten', date: '2026-11-19', entryId: 'adjusted-rice', eaten: false },
    ])
  })
})

describe('flushPendingWrites', () => {
  it('sends the queue in order once the connection is back', async () => {
    offline()
    await writeOrQueue({ kind: 'entry-eaten', date: '2026-11-19', entryId: 'adjusted-rice', eaten: true })
    await writeOrQueue({ kind: 'meal-eaten', date: '2026-11-19', mealName: 'Jantar', eaten: false })
    await flushPendingWrites()
    fetchMock.mockReset()
    fetchMock.mockImplementation(async () => jsonResponse(planDay))

    await flushPendingWrites()

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/diary/entries/adjusted-rice',
      '/api/diary/2026-11-19/meals/eaten',
    ])
    expect(pendingWrites()).toEqual([])
  })

  it('drops a write the server refuses and keeps the rest when the connection drops again', async () => {
    offline()
    await writeOrQueue({ kind: 'entry-eaten', date: '2026-11-19', entryId: 'gone', eaten: true })
    await writeOrQueue({ kind: 'weight', date: '2026-11-25', kilograms: 82.4 })
    await flushPendingWrites()
    fetchMock.mockReset()
    fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'Não encontrado' }, 404))
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await flushPendingWrites()

    expect(pendingWrites()).toEqual([{ kind: 'weight', date: '2026-11-25', kilograms: 82.4 }])
  })

  it('keeps the queue when the server fails', async () => {
    offline()
    await writeOrQueue({ kind: 'weight', date: '2026-11-25', kilograms: 82.4 })
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(jsonResponse({}, 503))

    await flushPendingWrites()

    expect(pendingWrites()).toHaveLength(1)
  })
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

describe('withPendingWeights', () => {
  it('adds or replaces the queued weights in date order', async () => {
    offline()
    await writeOrQueue({ kind: 'weight', date: '2026-11-24', kilograms: 82 })
    await writeOrQueue({ kind: 'weight', date: '2026-11-22', kilograms: 83 })

    expect(
      withPendingWeights([
        { date: '2026-11-23', kilograms: 82.5 },
        { date: '2026-11-24', kilograms: 81 },
      ]),
    ).toEqual([
      { date: '2026-11-22', kilograms: 83 },
      { date: '2026-11-23', kilograms: 82.5 },
      { date: '2026-11-24', kilograms: 82 },
    ])
  })
})

describe('forgetOfflineData', () => {
  it('drops the queue and the saved answers of the API', async () => {
    offline()
    await writeOrQueue({ kind: 'weight', date: '2026-11-25', kilograms: 82.4 })
    const deleteCache = vi.fn(async () => true)
    vi.stubGlobal('caches', { delete: deleteCache })

    await forgetOfflineData()

    expect(pendingWrites()).toEqual([])
    expect(deleteCache).toHaveBeenCalledWith('lyra-api')
  })
})
