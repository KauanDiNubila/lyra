import { describe, expect, it } from 'vitest'
import { formatChange, formatShortDate, formatDecimals, roundToTenth } from './weightRules.ts'

describe('formatShortDate', () => {
  it('writes day and month for the date button', () => {
    expect(formatShortDate('2026-11-03')).toBe('3 nov')
  })
})

describe('roundToTenth', () => {
  it('rounds only what is shown', () => {
    expect(roundToTenth(82.4666)).toBe(82.5)
    expect(roundToTenth(82.44)).toBe(82.4)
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
