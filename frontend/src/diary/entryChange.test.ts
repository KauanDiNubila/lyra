import { describe, expect, it } from 'vitest'
import { buildChange, canRemove, canSkip } from './entryChange.ts'
import { adjustedRice, lunchRice, skippedBeans } from './testSupport.ts'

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
