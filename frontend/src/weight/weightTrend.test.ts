import { describe, expect, it } from 'vitest'
import { trendOf, withinPeriod } from './weightTrend.ts'

describe('trendOf', () => {
  it('averages the weights of the seven calendar days that end on each day', () => {
    const trend = trendOf([
      { date: '2026-11-10', kilograms: 84 },
      { date: '2026-11-01', kilograms: 86 },
      { date: '2026-11-07', kilograms: 85 },
    ])

    expect(trend.map((point) => point.date)).toEqual(['2026-11-01', '2026-11-07', '2026-11-10'])
    expect(trend[0].average).toBe(86)
    expect(trend[1].average).toBe(85.5)
    expect(trend[2].average).toBe(84.5)
  })

  it('has nothing to show without weights', () => {
    expect(trendOf([])).toEqual([])
  })
})

describe('withinPeriod', () => {
  const points = trendOf([
    { date: '2026-08-01', kilograms: 90 },
    { date: '2026-11-01', kilograms: 86 },
    { date: '2026-11-30', kilograms: 84 },
  ])

  it('keeps the days of the period counting today', () => {
    expect(withinPeriod(points, '30', '2026-11-30').map((point) => point.date)).toEqual(['2026-11-01', '2026-11-30'])
    expect(withinPeriod(points, '90', '2026-11-30')).toHaveLength(2)
  })

  it('keeps everything for the whole history', () => {
    expect(withinPeriod(points, 'all', '2026-11-30')).toHaveLength(3)
  })
})
