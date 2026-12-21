import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, planDay } from '../diary/testSupport.ts'
import { calls, fetchMock } from '../session/testSupport.ts'
import { cancelPendingWeight, flushPendingWrites, forgetOfflineData, pendingWrites, writeOrQueue } from './pendingWrites.ts'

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

    expect(pendingWrites()).toMatchObject([{ kind: 'weight', date: '2026-11-25', kilograms: 82.4 }])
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

    expect(pendingWrites()).toMatchObject([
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

    expect(pendingWrites()).toMatchObject([{ kind: 'weight', date: '2026-11-25', kilograms: 82.4 }])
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

describe('cancelPendingWeight', () => {
  it('drops the queued weight of that day only', async () => {
    offline()
    await writeOrQueue({ kind: 'weight', date: '2026-11-24', kilograms: 82 })
    await writeOrQueue({ kind: 'weight', date: '2026-11-25', kilograms: 82.4 })

    cancelPendingWeight('2026-11-24')

    expect(pendingWrites()).toMatchObject([{ kind: 'weight', date: '2026-11-25', kilograms: 82.4 }])
  })
})

describe('writeOrQueue with writes already queued', () => {
  it('sends the older writes first and reports a refusal of its own write', async () => {
    offline()
    await writeOrQueue({ kind: 'weight', date: '2026-11-24', kilograms: 82 })
    fetchMock.mockReset()
    fetchMock.mockResolvedValueOnce(jsonResponse({ date: '2026-11-24', kilograms: 82 }))
    fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'Não encontrado' }, 404))

    await expect(
      writeOrQueue({ kind: 'entry-eaten', date: '2026-11-19', entryId: 'gone', eaten: true }),
    ).rejects.toThrow('Não encontrado')
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/weights/2026-11-24', '/api/diary/entries/gone'])
    expect(pendingWrites()).toEqual([])
  })
})

describe('forgetOfflineData', () => {
  it('drops the queue, the saved answers of the API and the saved picture', async () => {
    offline()
    await writeOrQueue({ kind: 'weight', date: '2026-11-25', kilograms: 82.4 })
    const deleteCache = vi.fn(async () => true)
    vi.stubGlobal('caches', { delete: deleteCache })

    await forgetOfflineData()

    expect(pendingWrites()).toEqual([])
    expect(deleteCache).toHaveBeenCalledWith('lyra-api')
    expect(deleteCache).toHaveBeenCalledWith('lyra-avatar')
  })
})
