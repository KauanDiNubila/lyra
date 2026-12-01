import { describe, expect, it } from 'vitest'
import { buildChange, buildNewEntry, buildQuickEntry, canRemove, canSkip, previewChange } from './entryChange.ts'
import { adjustedRice, lunchRice, macros, milkshake, nutella, rice, skippedBeans } from './testSupport.ts'

describe('the actions of an entry', () => {
  it('skips only entries from the plan that are not skipped yet', () => {
    expect(canSkip(adjustedRice)).toBe(true)
    expect(canSkip(skippedBeans)).toBe(false)
    expect(canSkip(lunchRice)).toBe(false)
  })

  it('removes only extra entries', () => {
    expect(canRemove(lunchRice)).toBe(true)
    expect(canRemove(adjustedRice)).toBe(false)
  })
})

describe('buildChange', () => {
  it('sends nothing when nothing changed', () => {
    expect(buildChange(lunchRice, 150, 'Almoço')).toBeNull()
  })

  it('sends the new quantity in the unit of the entry', () => {
    expect(buildChange(lunchRice, 200, 'Almoço')).toEqual({ quantity: { amount: 200, unit: 'GRAM' } })
  })

  it('sends the new meal without spaces around it', () => {
    expect(buildChange(lunchRice, 150, '  Jantar ')).toEqual({ mealName: 'Jantar' })
  })

  it('rejects an empty meal, a missing quantity and a negative one', () => {
    expect(buildChange(lunchRice, 200, ' ')).toBeNull()
    expect(buildChange(lunchRice, null, 'Almoço')).toBeNull()
    expect(buildChange(lunchRice, -1, 'Almoço')).toBeNull()
  })

  it('accepts zero only for an entry from the plan', () => {
    expect(buildChange(lunchRice, 0, 'Almoço')).toBeNull()
    expect(buildChange(adjustedRice, 0, 'Almoço')).toEqual({ quantity: { amount: 0, unit: 'GRAM' } })
  })
})

describe('swapping the food of an entry', () => {
  it('sends the new food with the quantity in its unit', () => {
    expect(buildChange(adjustedRice, 1, 'Almoço', milkshake)).toEqual({ foodId: 'milkshake', quantity: { amount: 1, unit: 'PORTION' } })
  })
})

describe('buildNewEntry', () => {
  it('logs the food in its unit and trims the meal', () => {
    expect(buildNewEntry(rice, 120, ' Lanche ')).toEqual({ foodId: 'rice', mealName: 'Lanche', quantity: { amount: 120, unit: 'GRAM' } })
  })

  it('needs a positive quantity and a meal', () => {
    expect(buildNewEntry(rice, 0, 'Lanche')).toBeNull()
    expect(buildNewEntry(rice, null, 'Lanche')).toBeNull()
    expect(buildNewEntry(rice, 100, '')).toBeNull()
  })
})

describe('buildQuickEntry', () => {
  const fields = { name: ' Pringles ', portions: '1', kcal: '150', protein: '1.5', carbohydrate: '14', fat: '9.5' }

  it('reads the numbers of one portion', () => {
    expect(buildQuickEntry(fields, 'Lanche')).toEqual({
      name: 'Pringles',
      mealName: 'Lanche',
      portions: 1,
      macros: { kcal: 150, protein: 1.5, carbohydrate: 14, fat: 9.5 },
    })
  })

  it('needs a name, every number and at least some portion', () => {
    expect(buildQuickEntry({ ...fields, name: 'P' }, 'Lanche')).toBeNull()
    expect(buildQuickEntry({ ...fields, fat: '' }, 'Lanche')).toBeNull()
    expect(buildQuickEntry({ ...fields, portions: '0' }, 'Lanche')).toBeNull()
    expect(buildQuickEntry({ ...fields, kcal: '-1' }, 'Lanche')).toBeNull()
  })
})

describe('previewChange', () => {
  it('compares a new quantity of a planned food with the plan', () => {
    const preview = previewChange(adjustedRice, 200)

    expect(preview?.comparedTo).toBe('plan')
    expect(preview?.macros.kcal).toBeCloseTo(256)
    expect(preview?.difference.kcal).toBeCloseTo(64)
    expect(preview?.difference.carbohydrate).toBeCloseTo(12.8)
  })

  it('compares an extra with what was saved', () => {
    const preview = previewChange(lunchRice, 300)

    expect(preview?.comparedTo).toBe('saved')
    expect(preview?.difference.kcal).toBeCloseTo(192.38775)
  })

  it('uses the plan to price a skipped food and the new food of a swap', () => {
    expect(previewChange(skippedBeans, 50)?.macros).toEqual(macros(38))
    expect(previewChange(skippedBeans, 50, nutella)?.macros.kcal).toBeCloseTo(269.5)
    expect(previewChange(adjustedRice, 100, rice)?.difference.kcal).toBeCloseTo(128.2585 - 192)
  })

  it('shows nothing without a valid quantity', () => {
    expect(previewChange(adjustedRice, null)).toBeNull()
    expect(previewChange(adjustedRice, -1)).toBeNull()
  })
})
