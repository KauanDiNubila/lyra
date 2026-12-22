import type { Food, Measure, Quantity } from '../foods/foodApi.ts'
import { defaultQuantity, sameMeasure } from '../foods/measures.ts'
import { parseNumber } from '../numbers.ts'
import type { DiaryEntry, EntryChange, Macros, NewEntry, NewQuickEntry } from './diaryApi.ts'
import { scaleMacros } from '../foods/scaleMacros.ts'

export type SwapFood = {
  id: string
  name: string
  referenceAmount: Quantity
  nutrients: Macros
  measure: Measure | null
}

export type PickedSwap = { food: SwapFood; amount: number }

export function pickSwap(food: Food): PickedSwap {
  const { amount, measure } = defaultQuantity(food)
  return { food: { ...food, measure }, amount }
}

export function planOptionsOf(entry: DiaryEntry): SwapFood[] {
  const options = entry.planned ? [entry.planned, ...entry.alternatives] : entry.alternatives
  return options
    .filter((option) => option.foodId !== entry.foodId)
    .map((option) => ({
      id: option.foodId,
      name: option.foodName,
      referenceAmount: option.quantity,
      nutrients: option.macros,
      measure: option.measure ?? null,
    }))
}

export function isFromPlan(entry: DiaryEntry): boolean {
  return entry.planned !== null
}

export function canSkip(entry: DiaryEntry): boolean {
  return isFromPlan(entry) && entry.origin !== 'SKIPPED'
}

export function canRemove(entry: DiaryEntry): boolean {
  return !isFromPlan(entry)
}

export function buildChange(
  entry: DiaryEntry,
  amount: number | null,
  swapFor: SwapFood | null = null,
  measure: Measure | null = entry.measure ?? null,
): EntryChange | null {
  if (amount === null) return null
  if (amount < 0 || (amount === 0 && !isFromPlan(entry))) return null
  const change: EntryChange = {}
  if (swapFor) {
    change.foodId = swapFor.id
    change.quantity = { amount, unit: swapFor.referenceAmount.unit }
  } else if (amount !== entry.quantity.amount || !sameMeasure(measure, entry.measure)) {
    change.quantity = { amount, unit: entry.quantity.unit }
  }
  if (change.quantity && measure) change.measure = measure
  return Object.keys(change).length === 0 ? null : change
}

export function buildNewEntry(food: Food, amount: number | null, mealName: string, measure: Measure | null = null): NewEntry | null {
  const meal = mealName.trim()
  if (amount === null || amount <= 0 || meal === '') return null
  const entry: NewEntry = { foodId: food.id, mealName: meal, quantity: { amount, unit: food.referenceAmount.unit } }
  if (measure) entry.measure = measure
  return entry
}

export type QuickFields = {
  name: string
  portions: string
  kcal: string
  protein: string
  carbohydrate: string
  fat: string
}

export function buildQuickEntry(fields: QuickFields, mealName: string): NewQuickEntry | null {
  const name = fields.name.trim()
  const meal = mealName.trim()
  const numbers = [fields.portions, fields.kcal, fields.protein, fields.carbohydrate, fields.fat].map(parseNumber)
  if (name.length < 2 || meal === '' || numbers.some((value) => value === null || value < 0)) return null
  const [portions, kcal, protein, carbohydrate, fat] = numbers as number[]
  if (portions <= 0) return null
  return { name, mealName: meal, portions, macros: { kcal, protein, carbohydrate, fat } }
}

export function referenceOf(entry: DiaryEntry): 'plan' | 'saved' {
  return entry.planned ? 'plan' : 'saved'
}

export type ChangePreview = {
  macros: Macros
  difference: Macros
  comparedTo: 'plan' | 'saved'
}

function macrosAt(entry: DiaryEntry, amount: number, swapFor: SwapFood | null): Macros | null {
  if (swapFor) return scaleMacros(swapFor.nutrients, swapFor.referenceAmount.amount, amount)
  if (entry.quantity.amount > 0) return scaleMacros(entry.macros, entry.quantity.amount, amount)
  const { planned } = entry
  if (planned && planned.foodId === entry.foodId && planned.quantity.amount > 0) {
    return scaleMacros(planned.macros, planned.quantity.amount, amount)
  }
  return null
}

export function previewChange(entry: DiaryEntry, amount: number | null, swapFor: SwapFood | null = null): ChangePreview | null {
  if (amount === null || amount < 0) return null
  const macros = macrosAt(entry, amount, swapFor)
  if (macros === null) return null
  const baseline = entry.planned?.macros ?? entry.macros
  return {
    macros,
    difference: {
      kcal: macros.kcal - baseline.kcal,
      protein: macros.protein - baseline.protein,
      carbohydrate: macros.carbohydrate - baseline.carbohydrate,
      fat: macros.fat - baseline.fat,
    },
    comparedTo: referenceOf(entry),
  }
}
