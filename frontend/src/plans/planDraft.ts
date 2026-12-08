export type ISOTimeString = `${number}:${number}`
import type { Measure, MeasurementUnit } from '../foods/foodApi.ts'
import type { Plan, PlanRequest } from './planApi.ts'

export type AlternativeDraft = {
  key: number
  foodId: string
  foodName: string
  unit: MeasurementUnit
  amount: number | null
  measure: Measure | null
}

export type ItemDraft = AlternativeDraft & {
  alternatives: AlternativeDraft[]
}

export type MealDraft = {
  key: number
  name: string
  time: ISOTimeString | null
  items: ItemDraft[]
}

export type PlanTarget = { kind: 'new' } | { kind: 'existing'; planId: string }

export type PlanFormState = {
  name: string
  startsOn: string
  endsOn: string
  kcal: number | null
  protein: number | null
  carbohydrate: number | null
  fat: number | null
  meals: MealDraft[]
}

let lastKey = 0

export function newKey(): number {
  lastKey += 1
  return lastKey
}

export function emptyMeal(): MealDraft {
  return { key: newKey(), name: '', time: null, items: [] }
}

export function emptyForm(): PlanFormState {
  return { name: '', startsOn: '', endsOn: '', kcal: null, protein: null, carbohydrate: null, fat: null, meals: [emptyMeal()] }
}

export function formFromPlan(plan: Plan): PlanFormState {
  return {
    name: plan.name,
    startsOn: plan.startsOn ?? '',
    endsOn: plan.endsOn ?? '',
    ...plan.targets,
    meals: plan.meals.map((meal) => ({
      key: newKey(),
      name: meal.name,
      time: (meal.time?.slice(0, 5) ?? null) as ISOTimeString | null,
      items: meal.items.map((item) => ({
        key: newKey(),
        foodId: item.foodId,
        foodName: item.foodName,
        unit: item.quantity.unit,
        amount: item.quantity.amount,
        measure: item.measure ?? null,
        alternatives: item.alternatives.map((alternative) => ({
          key: newKey(),
          foodId: alternative.foodId,
          foodName: alternative.foodName,
          unit: alternative.quantity.unit,
          amount: alternative.quantity.amount,
          measure: alternative.measure ?? null,
        })),
      })),
    })),
  }
}

export function toRequest(form: PlanFormState): PlanRequest | null {
  const name = form.name.trim()
  const { kcal, protein, carbohydrate, fat } = form
  if (name === '' || kcal === null || protein === null || carbohydrate === null || fat === null) return null
  if (form.meals.length === 0) return null
  const { startsOn, endsOn } = form
  if (endsOn !== '' && (startsOn === '' || endsOn < startsOn)) return null

  const meals: PlanRequest['meals'] = []
  const usedNames = new Set<string>()
  for (const meal of form.meals) {
    const mealName = meal.name.trim()
    if (mealName === '' || meal.items.length === 0 || usedNames.has(mealName.toLowerCase())) return null
    usedNames.add(mealName.toLowerCase())
    const items: PlanRequest['meals'][number]['items'] = []
    for (const item of meal.items) {
      if (item.amount === null || item.amount <= 0) return null
      const alternatives: PlanRequest['meals'][number]['items'][number]['alternatives'] = []
      const usedFoods = new Set([item.foodId])
      for (const alternative of item.alternatives) {
        if (alternative.amount === null || alternative.amount <= 0 || usedFoods.has(alternative.foodId)) return null
        usedFoods.add(alternative.foodId)
        alternatives.push({
          foodId: alternative.foodId,
          quantity: { amount: alternative.amount, unit: alternative.unit },
          measure: alternative.measure,
        })
      }
      items.push({ foodId: item.foodId, quantity: { amount: item.amount, unit: item.unit }, measure: item.measure, alternatives })
    }
    meals.push({ name: mealName, time: meal.time, items })
  }
  return { name, startsOn: startsOn || null, endsOn: endsOn || null, targets: { kcal, protein, carbohydrate, fat }, meals }
}
