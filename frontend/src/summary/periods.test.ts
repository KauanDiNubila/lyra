import { describe, expect, it } from 'vitest'
import { datesOf, includes, isPeriodKind, periodLabel, periodOf, shiftPeriod } from './periods.ts'

describe('periods of the summary', () => {
  it('takes the week from monday to sunday and the whole month', () => {
    expect(periodOf('week', '2026-12-10')).toEqual({ kind: 'week', from: '2026-12-07', to: '2026-12-13' })
    expect(periodOf('week', '2026-12-13')).toEqual({ kind: 'week', from: '2026-12-07', to: '2026-12-13' })
    expect(periodOf('month', '2026-02-14')).toEqual({ kind: 'month', from: '2026-02-01', to: '2026-02-28' })
  })

  it('moves a week or a month at a time, across years', () => {
    expect(shiftPeriod(periodOf('week', '2026-12-30'), 1)).toEqual({ kind: 'week', from: '2027-01-04', to: '2027-01-10' })
    expect(shiftPeriod(periodOf('month', '2026-01-31'), -1)).toEqual({ kind: 'month', from: '2025-12-01', to: '2025-12-31' })
    expect(shiftPeriod(periodOf('month', '2026-01-31'), 1)).toEqual({ kind: 'month', from: '2026-02-01', to: '2026-02-28' })
  })

  it('lists every date of the period', () => {
    expect(datesOf(periodOf('week', '2026-12-10'))).toEqual([
      '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13',
    ])
    expect(datesOf(periodOf('month', '2026-12-10'))).toHaveLength(31)
  })

  it('knows whether a date is inside the period', () => {
    const week = periodOf('week', '2026-12-10')
    expect(includes(week, '2026-12-07')).toBe(true)
    expect(includes(week, '2026-12-13')).toBe(true)
    expect(includes(week, '2026-12-14')).toBe(false)
  })

  it('names the week by its days and the month by its name', () => {
    expect(periodLabel(periodOf('week', '2026-12-10'))).toBe('7 a 13 de dez.')
    expect(periodLabel(periodOf('week', '2026-12-30'))).toBe('28 de dez. a 3 de jan.')
    expect(periodLabel(periodOf('month', '2026-12-10'))).toBe('Dezembro de 2026')
  })

  it('accepts only week and month as kinds', () => {
    expect(isPeriodKind('week')).toBe(true)
    expect(isPeriodKind('month')).toBe(true)
    expect(isPeriodKind('year')).toBe(false)
  })
})
