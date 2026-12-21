import type { MacroValues } from './formatNutrients.ts'

export function scaleMacros(macros: MacroValues, from: number, to: number): MacroValues {
  const ratio = to / from
  return {
    kcal: macros.kcal * ratio,
    protein: macros.protein * ratio,
    carbohydrate: macros.carbohydrate * ratio,
    fat: macros.fat * ratio,
  }
}
