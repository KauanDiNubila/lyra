import { describe, expect, it } from 'vitest'
import { copyOfPlan, duplicateMeal, emptyForm, formFromPlan, toRequest, type PlanFormState } from './planDraft.ts'
import { cutting } from './testSupport.ts'

function validForm(): PlanFormState {
  return formFromPlan(cutting)
}

describe('copies', () => {
  it('numbers each new copy of a meal, so the names never repeat', () => {
    const once = duplicateMeal(validForm().meals, validForm().meals[0].key)
    const form = validForm()
    const first = duplicateMeal(form.meals, form.meals[0].key)
    const second = duplicateMeal(first, first[0].key)
    const copyOfCopy = duplicateMeal(second, second[1].key)

    expect(once).toHaveLength(2)
    expect(copyOfCopy.map((meal) => meal.name)).toEqual(['Almoço', 'Almoço (cópia 2)', 'Almoço (cópia 3)', 'Almoço (cópia)', 'Jantar'])
  })

  it('keeps a long plan name up to the limit of a plan', () => {
    expect(copyOfPlan({ ...cutting, name: 'a'.repeat(100) }).name).toBe(`${'a'.repeat(92)} (cópia)`)
    expect(copyOfPlan({ ...cutting, name: 'b'.repeat(60) }).name).toBe(`${'b'.repeat(60)} (cópia)`)
  })
})

describe('turning the form into a request', () => {
  it('sends the plan the way it was loaded, with trimmed names and times without seconds', () => {
    const form = validForm()
    form.name = '  Cutting  '
    form.meals[0].name = ' Almoço '

    const request = toRequest(form)

    expect(request).toEqual({
      name: 'Cutting',
      startsOn: null,
      endsOn: null,
      targets: cutting.targets,
      meals: [
        {
          name: 'Almoço',
          time: '12:30',
          notes: null,
          items: [
            {
              foodId: 'rice',
              quantity: { amount: 150, unit: 'GRAM' },
              measure: null,
              alternatives: [{ foodId: 'potato', quantity: { amount: 400, unit: 'GRAM' }, measure: null }],
            },
          ],
        },
        { name: 'Jantar', time: null, notes: null, items: [{ foodId: 'milkshake', quantity: { amount: 1, unit: 'PORTION' }, measure: null, alternatives: [] }] },
      ],
    })
  })

  it('has nothing to send for a new empty form', () => {
    expect(toRequest(emptyForm())).toBeNull()
  })

  it.each([
    ['a blank plan name', (form: PlanFormState) => { form.name = '   ' }],
    ['a missing target', (form: PlanFormState) => { form.fat = null }],
    ['no meals', (form: PlanFormState) => { form.meals = [] }],
    ['a blank meal name', (form: PlanFormState) => { form.meals[1].name = ' ' }],
    ['two meals with the same name', (form: PlanFormState) => { form.meals[1].name = ' almoço ' }],
    ['a meal without items', (form: PlanFormState) => { form.meals[1].items = [] }],
    ['a missing quantity', (form: PlanFormState) => { form.meals[0].items[0].amount = null }],
    ['a quantity of zero', (form: PlanFormState) => { form.meals[0].items[0].amount = 0 }],
    ['an alternative without quantity', (form: PlanFormState) => { form.meals[0].items[0].alternatives[0].amount = null }],
    ['an end without a start', (form: PlanFormState) => { form.endsOn = '2026-12-13' }],
    ['an end before the start', (form: PlanFormState) => {
      form.startsOn = '2026-12-13'
      form.endsOn = '2026-12-07'
    }],
    ['an alternative of zero', (form: PlanFormState) => { form.meals[0].items[0].alternatives[0].amount = 0 }],
    ['an alternative with the food of the item', (form: PlanFormState) => { form.meals[0].items[0].alternatives[0].foodId = 'rice' }],
    ['the same alternative twice', (form: PlanFormState) => {
      const [potato] = form.meals[0].items[0].alternatives
      form.meals[0].items[0].alternatives.push({ ...potato, key: potato.key + 1000 })
    }],
  ])('has nothing to send with %s', (_case, spoil) => {
    const form = validForm()
    spoil(form)

    expect(toRequest(form)).toBeNull()
  })

  it('sends the period of the plan, with the end optional', () => {
    const form = validForm()
    form.startsOn = '2026-12-07'

    expect(toRequest(form)).toMatchObject({ startsOn: '2026-12-07', endsOn: null })

    form.endsOn = '2026-12-13'

    expect(toRequest(form)).toMatchObject({ startsOn: '2026-12-07', endsOn: '2026-12-13' })
  })

  it('loads the period of a plan into the form', () => {
    const form = formFromPlan({ ...cutting, startsOn: '2026-12-07', endsOn: '2026-12-13' })

    expect(form).toMatchObject({ startsOn: '2026-12-07', endsOn: '2026-12-13' })
  })

  it('accepts targets of zero', () => {
    const form = validForm()
    form.kcal = 0

    expect(toRequest(form)?.targets.kcal).toBe(0)
  })
})
