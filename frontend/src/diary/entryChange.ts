import type { Food } from '../foods/foodApi.ts'
import { parseNumber } from '../numbers.ts'
import type { DiaryEntry, EntryChange, NewEntry, NewQuickEntry } from './diaryApi.ts'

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
  mealName: string,
  swapFor: Food | null = null,
): EntryChange | null {
  const meal = mealName.trim()
  if (amount === null || meal === '') return null
  if (amount < 0 || (amount === 0 && !isFromPlan(entry))) return null
  const change: EntryChange = {}
  if (swapFor) {
    change.foodId = swapFor.id
    change.quantity = { amount, unit: swapFor.referenceAmount.unit }
  } else if (amount !== entry.quantity.amount) {
    change.quantity = { amount, unit: entry.quantity.unit }
  }
  if (meal !== entry.mealName) change.mealName = meal
  return Object.keys(change).length === 0 ? null : change
}

export function buildNewEntry(food: Food, amount: number | null, mealName: string): NewEntry | null {
  const meal = mealName.trim()
  if (amount === null || amount <= 0 || meal === '') return null
  return { foodId: food.id, mealName: meal, quantity: { amount, unit: food.referenceAmount.unit } }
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
