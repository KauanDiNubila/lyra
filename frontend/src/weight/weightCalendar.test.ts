import { describe, expect, it } from 'vitest'
import { changeBetween, weeksOfMonth } from './weightCalendar.ts'

const weights = [
  { date: '2026-10-30', kilograms: 85 },
  { date: '2026-11-03', kilograms: 84 },
  { date: '2026-11-20', kilograms: 83 },
]

describe('weeksOfMonth', () => {
  it('returns whole weeks from Monday that cover the month', () => {
    const weeks = weeksOfMonth(new Date(2026, 11, 1))

    expect(weeks).toHaveLength(5)
    expect(weeks[0][0]).toBe('2026-11-30')
    expect(weeks[4][6]).toBe('2027-01-03')
  })
})

describe('changeBetween', () => {
  it('compares the last weight of the range with the last one before it', () => {
    expect(changeBetween(weights, '2026-11-01', '2026-11-30')).toBe(-2)
  })

  it('compares with the first weight of the range when there is none before', () => {
    expect(changeBetween(weights, '2026-10-01', '2026-11-05')).toBe(-1)
  })

  it('ignores a previous weight older than a week before the range', () => {
    expect(changeBetween(weights, '2026-11-15', '2026-11-30')).toBeNull()
    expect(changeBetween([...weights, { date: '2026-11-25', kilograms: 82 }], '2026-11-15', '2026-11-30')).toBe(-1)
  })

  it('accepts an older previous weight when the caller allows it', () => {
    expect(changeBetween(weights, '2026-11-15', '2026-11-30', '2026-11-01')).toBe(-1)
  })

  it('has no change without a weight in the range', () => {
    expect(changeBetween(weights, '2026-11-04', '2026-11-19')).toBeNull()
  })

  it('has no change with a single weight ever', () => {
    expect(changeBetween(weights.slice(0, 1), '2026-10-01', '2026-10-31')).toBeNull()
  })
})
