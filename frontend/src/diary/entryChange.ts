import type { DiaryEntry, EntryChange } from './diaryApi.ts'

export function isFromPlan(entry: DiaryEntry): boolean {
  return entry.planned !== null
}

export function canSkip(entry: DiaryEntry): boolean {
  return isFromPlan(entry) && entry.origin !== 'SKIPPED'
}

export function canRemove(entry: DiaryEntry): boolean {
  return !isFromPlan(entry)
}

export function buildChange(entry: DiaryEntry, amount: number | null, mealName: string): EntryChange | null {
  const meal = mealName.trim()
  if (amount === null || Number.isNaN(amount) || meal === '') return null
  if (amount < 0 || (amount === 0 && !isFromPlan(entry))) return null
  const change: EntryChange = {}
  if (amount !== entry.quantity.amount) change.quantity = { amount, unit: entry.quantity.unit }
  if (meal !== entry.mealName) change.mealName = meal
  return Object.keys(change).length === 0 ? null : change
}

export function toAmount(text: string): number | null {
  if (text.trim() === '') return null
  const value = Number(text)
  return Number.isNaN(value) ? null : value
}
