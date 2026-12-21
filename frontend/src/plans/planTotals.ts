import type { MacroValues } from '../foods/formatNutrients.ts'
import { scaleMacros } from '../foods/scaleMacros.ts'
import type { ItemDraft, MealDraft } from './planDraft.ts'

const ZERO: MacroValues = { kcal: 0, protein: 0, carbohydrate: 0, fat: 0 }

export function mealTotals(meal: MealDraft): MacroValues | null {
  return sumOf(meal.items.map(itemTotals))
}

export function dayTotals(meals: MealDraft[]): MacroValues | null {
  return sumOf(meals.map(mealTotals))
}

function itemTotals({ amount, referenceAmount, nutrients }: ItemDraft): MacroValues | null {
  if (!referenceAmount || !nutrients) return null
  return scaleMacros(nutrients, referenceAmount.amount, amount ?? 0)
}

function sumOf(values: (MacroValues | null)[]): MacroValues | null {
  return values.reduce<MacroValues | null>(
    (total, value) =>
      total && value
        ? {
            kcal: total.kcal + value.kcal,
            protein: total.protein + value.protein,
            carbohydrate: total.carbohydrate + value.carbohydrate,
            fat: total.fat + value.fat,
          }
        : null,
    ZERO,
  )
}
