import { describe, expect, it } from 'vitest'
import { mealForHour, suggestMeals } from './meals.ts'

describe('mealForHour', () => {
  it.each([
    [7, 'Café da manhã'],
    [10, 'Almoço'],
    [15, 'Lanche'],
    [19, 'Jantar'],
    [23, 'Ceia'],
  ])('suggests the meal of %i hours', (hour, meal) => {
    expect(mealForHour(hour)).toBe(meal)
  })
})

describe('suggestMeals', () => {
  it('keeps the meals of the day first and adds the defaults once', () => {
    expect(suggestMeals(['Pré-treino', 'Almoço'])).toEqual(['Pré-treino', 'Almoço', 'Café da manhã', 'Lanche', 'Jantar', 'Ceia'])
  })
})
