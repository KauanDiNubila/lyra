import { describe, expect, it } from 'vitest'
import { rice } from '../diary/testSupport.ts'
import { closestWholeOrHalf, defaultQuantity, isWholeOrHalf, sameMeasure, switchMeasure, toAmount, toCount } from './measures.ts'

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

  it('rounds to a whole number of measures when switching, never below one', () => {
    const egg = { name: 'unidade', pluralName: 'unidades', amount: 45 }
    expect(switchMeasure(100, egg)).toBe(90)
    expect(switchMeasure(10, egg)).toBe(45)
    expect(switchMeasure(0, egg)).toBe(0)
    expect(switchMeasure(100, null)).toBe(100)
  })

  it('counts in wholes and halves, never below a half unless it is zero', () => {
    const egg = { name: 'unidade', pluralName: 'unidades', amount: 45 }
    expect([100, 60, 67.5, 5, 0].map((grams) => closestWholeOrHalf(grams, egg))).toEqual([90, 67.5, 67.5, 22.5, 0])
    expect(closestWholeOrHalf(102.3, null)).toBe(102.3)
    expect([2, 2.5, 2.2, 2.25].map(isWholeOrHalf)).toEqual([true, true, false, false])
  })

  it('starts a food in one unit or slice, and in its own unit otherwise', () => {
    const spoon = { id: 's', own: false, name: 'colher de sopa', pluralName: 'colheres de sopa', amount: 25 }
    const unit = { id: 'u', own: false, name: 'unidade', pluralName: 'unidades', amount: 355 }
    expect(defaultQuantity({ ...rice, measures: [spoon, { ...slice, id: 'f', own: false }, unit] })).toEqual({ amount: 355, measure: { name: 'unidade', pluralName: 'unidades', amount: 355 } })
    expect(defaultQuantity({ ...rice, measures: [spoon, { ...slice, id: 'f', own: false }] })).toEqual({ amount: 25, measure: slice })
    expect(defaultQuantity({ ...rice, measures: [spoon] })).toEqual({ amount: 100, measure: null })
    expect(defaultQuantity(rice)).toEqual({ amount: 100, measure: null })
  })

  it('starts a drink in one can, then in one bottle', () => {
    const can = { id: 'l', own: false, name: 'lata', pluralName: 'latas', amount: 350 }
    const bottle = { id: 'g', own: false, name: 'garrafa', pluralName: 'garrafas', amount: 500 }
    const cup = { id: 'c', own: false, name: 'copo americano', pluralName: 'copos americanos', amount: 150 }
    expect(defaultQuantity({ ...rice, measures: [cup, bottle, can] })).toEqual({ amount: 350, measure: { name: 'lata', pluralName: 'latas', amount: 350 } })
    expect(defaultQuantity({ ...rice, measures: [cup, bottle] })).toEqual({ amount: 500, measure: { name: 'garrafa', pluralName: 'garrafas', amount: 500 } })
    expect(defaultQuantity({ ...rice, measures: [cup] })).toEqual({ amount: 100, measure: null })
  })

  it('starts in the count noun of a product label, but not in a spoon or cup', () => {
    const cookie = { id: 'b', own: false, name: 'bolacha', pluralName: 'bolachas', amount: 13.3333 }
    const spoon = { id: 's', own: false, name: 'colher de sopa', pluralName: 'colheres de sopa', amount: 25 }
    expect(defaultQuantity({ ...rice, measures: [spoon, cookie] })).toEqual({ amount: 13.3333, measure: { name: 'bolacha', pluralName: 'bolachas', amount: 13.3333 } })
    expect(defaultQuantity({ ...rice, measures: [spoon] })).toEqual({ amount: 100, measure: null })
  })

  it('compares measures by name, ignoring case', () => {
    expect(sameMeasure(slice, { ...slice, name: 'Fatia', amount: 30 })).toBe(true)
    expect(sameMeasure(slice, { ...slice, name: 'unidade' })).toBe(false)
    expect(sameMeasure(null, undefined)).toBe(true)
    expect(sameMeasure(slice, null)).toBe(false)
  })
})
