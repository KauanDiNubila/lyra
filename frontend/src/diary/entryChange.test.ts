import { describe, expect, it } from 'vitest'
import { buildChange, buildNewEntry, buildQuickEntry, canRemove, canSkip, planOptionsOf, previewChange } from './entryChange.ts'
import { adjustedRice, lunchRice, macros, milkshake, nutella, rice, skippedBeans, snackApple } from './testSupport.ts'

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
    expect(buildChange(lunchRice, 150)).toBeNull()
  })

  it('sends the new quantity in the unit of the entry', () => {
    expect(buildChange(lunchRice, 200)).toEqual({ quantity: { amount: 200, unit: 'GRAM' } })
  })

  it('rejects a missing quantity and a negative one', () => {
    expect(buildChange(lunchRice, null)).toBeNull()
    expect(buildChange(lunchRice, -1)).toBeNull()
  })

  it('accepts zero only for an entry from the plan', () => {
    expect(buildChange(lunchRice, 0)).toBeNull()
    expect(buildChange(adjustedRice, 0)).toEqual({ quantity: { amount: 0, unit: 'GRAM' } })
  })
})

describe('the household measure of an entry', () => {
  const spoon = { name: 'colher de sopa', pluralName: 'colheres de sopa', amount: 25 }

  it('sends the measure together with the quantity', () => {
    expect(buildChange(lunchRice, 150, null, spoon)).toEqual({ quantity: { amount: 150, unit: 'GRAM' }, measure: spoon })
  })

  it('goes back to the unit of the food by sending the quantity without a measure', () => {
    const inSpoons = { ...lunchRice, measure: spoon }

    expect(buildChange(inSpoons, 150, null, null)).toEqual({ quantity: { amount: 150, unit: 'GRAM' } })
    expect(buildChange(inSpoons, 150, null, { ...spoon, name: 'Colher de Sopa' })).toBeNull()
  })

  it('takes the measure of the plan option when swapping', () => {
    const option = { ...milkshake, measure: { name: 'copo', pluralName: 'copos', amount: 1 } }

    expect(buildChange(adjustedRice, 2, option, option.measure)).toEqual({
      foodId: 'milkshake',
      quantity: { amount: 2, unit: 'PORTION' },
      measure: option.measure,
    })
  })

  it('lists the plan options with their measures', () => {
    const scoop = { name: 'escumadeira', pluralName: 'escumadeiras', amount: 85 }
    const pasta = { foodId: 'pasta', foodName: 'Macarrão', quantity: { amount: 170, unit: 'GRAM' as const }, measure: scoop, macros: macros(200) }
    const withMeasure = { ...skippedBeans, alternatives: [pasta] }

    expect(planOptionsOf(withMeasure).at(-1)?.measure).toEqual(scoop)
  })
})

describe('swapping the food of an entry', () => {
  it('sends the new food with the quantity in its unit', () => {
    expect(buildChange(adjustedRice, 1, { ...milkshake, measure: null })).toEqual({ foodId: 'milkshake', quantity: { amount: 1, unit: 'PORTION' } })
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
    expect(previewChange(skippedBeans, 50, { ...nutella, measure: null })?.macros.kcal).toBeCloseTo(269.5)
    expect(previewChange(adjustedRice, 100, { ...rice, measure: null })?.difference.kcal).toBeCloseTo(128.2585 - 192)
  })

  it('shows nothing without a valid quantity', () => {
    expect(previewChange(adjustedRice, null)).toBeNull()
    expect(previewChange(adjustedRice, -1)).toBeNull()
  })
})

describe('the options of the plan for an entry', () => {
  const potato = { foodId: 'potato', foodName: 'Batata', quantity: { amount: 400, unit: 'GRAM' as const }, macros: macros(208) }

  it('lists the planned food first and leaves out the food already eaten', () => {
    const swappedToPotato = { ...adjustedRice, foodId: 'potato', origin: 'SWAPPED' as const, alternatives: [potato] }

    expect(planOptionsOf(swappedToPotato)).toEqual([
      { id: 'rice', name: 'Arroz, tipo 1, cozido', referenceAmount: { amount: 150, unit: 'GRAM' }, nutrients: macros(192), measure: null },
    ])
    expect(planOptionsOf({ ...adjustedRice, alternatives: [potato] }).map((option) => option.id)).toEqual(['potato'])
  })

  it('has none for an extra', () => {
    expect(planOptionsOf(snackApple)).toEqual([])
  })
})

