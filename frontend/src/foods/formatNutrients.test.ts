import { describe, expect, it } from 'vitest'
import { formatQuantity, formatReference } from './formatNutrients.ts'

describe('formatReference', () => {
  it.each([
    [{ amount: 100, unit: 'GRAM' as const }, '100g'],
    [{ amount: 250, unit: 'MILLILITER' as const }, '250ml'],
    [{ amount: 0.5, unit: 'PORTION' as const }, '0,5 porção'],
    [{ amount: 1, unit: 'PORTION' as const }, '1 porção'],
    [{ amount: 1.5, unit: 'PORTION' as const }, '1,5 porções'],
    [{ amount: 2, unit: 'PORTION' as const }, '2 porções'],
  ])('writes %j as %s', (reference, expected) => {
    expect(formatReference(reference)).toBe(expected)
  })
})

describe('formatQuantity', () => {
  const slice = { name: 'fatia', pluralName: 'fatias', amount: 25 }

  it.each([
    [75, '3 fatias (75g)'],
    [25, '1 fatia (25g)'],
    [37.5, '1,5 fatias (37,5g)'],
    [12.5, '0,5 fatia (12,5g)'],
    [26, '1 fatia (26g)'],
  ])('writes %d g with a slice measure as %s', (amount, expected) => {
    expect(formatQuantity({ amount, unit: 'GRAM' }, slice)).toBe(expected)
  })

  it('writes the food unit alone without a measure', () => {
    expect(formatQuantity({ amount: 75, unit: 'GRAM' }, null)).toBe('75g')
  })
})
