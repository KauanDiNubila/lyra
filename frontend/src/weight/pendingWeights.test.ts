import { beforeEach, describe, expect, it, vi } from 'vitest'
import { pendingWrites, writeOrQueue } from '../offline/pendingWrites.ts'
import { fetchMock } from '../session/testSupport.ts'
import { deleteWeightAndPending, pendingWeightOn, withPendingWeights } from './pendingWeights.ts'

function offline() {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('pendingWeightOn', () => {
  it('finds the queued weight of that day only', async () => {
    offline()
    await writeOrQueue({ kind: 'weight', date: '2026-11-24', kilograms: 82 })

    expect(pendingWeightOn('2026-11-24')).toEqual({ date: '2026-11-24', kilograms: 82 })
    expect(pendingWeightOn('2026-11-25')).toBeUndefined()
  })
})

describe('deleteWeightAndPending', () => {
  it('drops a queued weight the server never received', async () => {
    offline()
    await writeOrQueue({ kind: 'weight', date: '2026-11-24', kilograms: 82 })
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(new Response('{}', { status: 404 }))

    await deleteWeightAndPending('2026-11-24')

    expect(pendingWrites()).toEqual([])
  })

  it('keeps the queued weight when there is no connection', async () => {
    offline()
    await writeOrQueue({ kind: 'weight', date: '2026-11-24', kilograms: 82 })

    await expect(deleteWeightAndPending('2026-11-24')).rejects.toThrow()

    expect(pendingWeightOn('2026-11-24')).toEqual({ date: '2026-11-24', kilograms: 82 })
  })

  it('reports a weight that is neither on the server nor queued', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 404 }))

    await expect(deleteWeightAndPending('2026-11-24')).rejects.toThrow()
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
