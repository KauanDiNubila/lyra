import { beforeEach, describe, expect, it, vi } from 'vitest'
import { writeOrQueue } from '../offline/pendingWrites.ts'
import { fetchMock } from '../session/testSupport.ts'
import { withPendingWeights } from './pendingWeights.ts'

function offline() {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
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
