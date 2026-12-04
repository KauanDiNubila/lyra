import { describe, expect, it } from 'vitest'
import { formatDayOfMonth, formatMonth, monthBounds, shiftDay, todayIso, weekOf } from './dates.ts'

describe('todayIso', () => {
  it('uses the local date, not the UTC date', () => {
    expect(todayIso(new Date('2026-11-20T01:30:00Z'))).toBe('2026-11-19')
  })

  it('pads the month and the day', () => {
    expect(todayIso(new Date(2026, 0, 5, 12))).toBe('2026-01-05')
  })
})

describe('shiftDay', () => {
  it.each([
    ['2026-11-19', 1, '2026-11-20'],
    ['2026-11-19', -1, '2026-11-18'],
    ['2026-11-30', 1, '2026-12-01'],
    ['2026-01-01', -1, '2025-12-31'],
    ['2028-02-28', 1, '2028-02-29'],
  ])('moves %s by %i day to %s', (date, days, expected) => {
    expect(shiftDay(date, days)).toBe(expected)
  })
})

describe('weekOf', () => {
  it('lists the seven days from Monday to Sunday', () => {
    expect(weekOf('2026-11-26')).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ])
  })

  it('starts on the Monday before a Sunday', () => {
    expect(weekOf('2026-11-29')[0]).toBe('2026-11-23')
  })

  it('crosses the end of the month', () => {
    expect(weekOf('2026-12-01')).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ])
  })
})

describe('formatDayOfMonth', () => {
  it('shows the day without a leading zero', () => {
    expect(formatDayOfMonth('2026-12-01')).toBe('1')
    expect(formatDayOfMonth('2026-11-30')).toBe('30')
  })
})

describe('formatMonth', () => {
  it('names the month and the year with a capital letter', () => {
    expect(formatMonth(new Date(2026, 11, 1))).toBe('Dezembro de 2026')
  })
})

describe('monthBounds', () => {
  it('goes from the first to the last day of the month, leap years included', () => {
    expect(monthBounds(new Date(2026, 10, 19))).toEqual({ first: '2026-11-01', last: '2026-11-30' })
    expect(monthBounds(new Date(2028, 1, 10))).toEqual({ first: '2028-02-01', last: '2028-02-29' })
  })
})
