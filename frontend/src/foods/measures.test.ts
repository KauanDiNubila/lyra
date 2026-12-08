import { describe, expect, it } from 'vitest'
import { sameMeasure, toAmount, toCount } from './measures.ts'

const slice = { name: 'fatia', pluralName: 'fatias', amount: 25 }

describe('household measure arithmetic', () => {
  it('counts an amount in the measure', () => {
    expect(toCount(75, slice)).toBe(3)
    expect(toCount(30, slice)).toBe(1.2)
  })

  it('turns a count back into the food unit', () => {
    expect(toAmount(1.5, slice)).toBe(37.5)
  })

  it('keeps the food unit without a measure', () => {
    expect(toCount(75, null)).toBe(75)
    expect(toAmount(75, null)).toBe(75)
  })

  it('compares measures by name, ignoring case', () => {
    expect(sameMeasure(slice, { ...slice, name: 'Fatia', amount: 30 })).toBe(true)
    expect(sameMeasure(slice, { ...slice, name: 'unidade' })).toBe(false)
    expect(sameMeasure(null, undefined)).toBe(true)
    expect(sameMeasure(slice, null)).toBe(false)
  })
})
