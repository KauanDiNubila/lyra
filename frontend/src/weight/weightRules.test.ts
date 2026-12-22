import { describe, expect, it } from 'vitest'
import { formatChange, formatShortDate, formatDecimals, roundToHundredth, weightFormState } from './weightRules.ts'

describe('formatShortDate', () => {
  it('writes day and month for the date button', () => {
    expect(formatShortDate('2026-11-03')).toBe('3 nov')
  })
})

describe('roundToHundredth', () => {
  it('drops the noise of decimal sums', () => {
    expect(roundToHundredth(82.55 + 0.1)).toBe(82.65)
    expect(roundToHundredth(82.3 - 0.1)).toBe(82.2)
  })
})

describe('formatDecimals', () => {
  it('writes one decimal, or two when the weight has them', () => {
    expect(formatDecimals(84)).toBe('84,0')
    expect(formatDecimals(82.55)).toBe('82,55')
  })
})

describe('formatChange', () => {
  it('signs the difference and leaves zero bare', () => {
    expect(formatChange(0.4)).toBe('+0,4')
    expect(formatChange(-0.35)).toBe('-0,35')
    expect(formatChange(0)).toBe('0')
  })
})

describe('weightFormState', () => {
  const existing = { date: '2026-11-25', kilograms: 82.4 }

  it.each([
    ['new', { kilograms: 82.4, existing: undefined, isQueued: false, isConfirmed: false }],
    ['replacing', { kilograms: 83, existing, isQueued: false, isConfirmed: false }],
    ['replacing', { kilograms: 83, existing, isQueued: true, isConfirmed: false }],
    ['unchanged', { kilograms: 82.4, existing, isQueued: false, isConfirmed: false }],
    ['queued', { kilograms: 82.4, existing, isQueued: true, isConfirmed: false }],
    ['confirmed', { kilograms: 82.4, existing, isQueued: false, isConfirmed: true }],
    ['confirmed', { kilograms: 82.4, existing: undefined, isQueued: false, isConfirmed: true }],
  ])('is %s for %o', (state, form) => {
    expect(weightFormState(form)).toBe(state)
  })
})
