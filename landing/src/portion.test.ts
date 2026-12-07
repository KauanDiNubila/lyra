import { expect, test } from 'vitest'
import { bendOf, changeKcal, dayKcal, gramsAfterDrag, gramsOnTheWay, PLANNED_KCAL, PLANNED_LUNCH_KCAL } from './portion.ts'
import { lunchItems, meals } from './samplePlan.ts'

test('100 g more of rice adds 128 kcal to the day', () => {
  expect(dayKcal(150)).toBe(2100)
  expect(dayKcal(250)).toBe(2228)
  expect(dayKcal(50)).toBe(1972)
})

test('the string is straight on the planned portion', () => {
  expect(bendOf(150)).toBe(0)
  expect(bendOf(350)).toBe(1)
  expect(bendOf(50)).toBe(-0.5)
})

test('a drag changes the grams in steps', () => {
  expect(gramsAfterDrag(150, 101, 200)).toBe(250)
  expect(gramsAfterDrag(250, -50, 200)).toBe(200)
})

test('a long drag stays within the limits', () => {
  expect(gramsAfterDrag(250, 5000, 200)).toBe(350)
  expect(gramsAfterDrag(250, -5000, 200)).toBe(50)
})

test('the lunch changes on the way from the plan to what was eaten', () => {
  expect(gramsOnTheWay(250, 0)).toBe(150)
  expect(gramsOnTheWay(250, 0.5)).toBe(200)
  expect(gramsOnTheWay(250, 1)).toBe(250)
  expect(changeKcal(250)).toBe(128)
})

test('the sample meals add up to the planned day', () => {
  expect(meals.reduce((sum, meal) => sum + meal.kcal, 0)).toBe(PLANNED_KCAL)
  expect(lunchItems.reduce((sum, item) => sum + item.kcal, 0)).toBe(PLANNED_LUNCH_KCAL)
})
