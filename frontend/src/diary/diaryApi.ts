import { ApiError, ensureOk, readJson, send } from '../http.ts'
import type { Measure, Quantity } from '../foods/foodApi.ts'

export type Macros = {
  kcal: number
  protein: number
  carbohydrate: number
  fat: number
}

export type Origin = 'EXTRA' | 'PLANNED' | 'ADJUSTED' | 'SKIPPED' | 'SWAPPED'

export type Planned = {
  foodId: string
  foodName: string
  quantity: Quantity
  measure?: Measure | null
  macros: Macros
}

export type Alternative = {
  foodId: string
  foodName: string
  quantity: Quantity
  measure?: Measure | null
  macros: Macros
}

export type DiaryEntry = {
  id: string
  date: string
  mealName: string
  foodId: string
  foodName: string
  quantity: Quantity
  measure?: Measure | null
  macros: Macros
  origin: Origin
  planned: Planned | null
  eaten: boolean
  alternatives: Alternative[]
}

export type Meal = {
  name: string
  entries: DiaryEntry[]
  total: Macros
  eatenTotal: Macros
  plannedTotal: Macros
  differenceFromPlan: Macros
  notes?: string | null
}

export type DiaryDay = {
  date: string
  status: DayStatus
  meals: Meal[]
  total: Macros
  eatenTotal: Macros
  plannedTotal: Macros
  differenceFromPlan: Macros
  targets: Macros | null
  differenceFromTargets: Macros | null
}

export type NewEntry = {
  foodId: string
  mealName: string
  quantity: Quantity
  measure?: Measure
}

export type EntryChange = {
  foodId?: string
  quantity?: Quantity
  measure?: Measure | null
  mealName?: string
  eaten?: boolean
}

export type DayStatus = 'COMPLETE' | 'PARTIAL' | 'NOT_MARKED'

export type DayStatusOfDate = {
  date: string
  status: DayStatus
}

export async function fetchDayStatuses(from: string, to: string, signal: AbortSignal): Promise<DayStatusOfDate[]> {
  const response = await send(`/api/diary/days?from=${from}&to=${to}`, { signal })
  return readJson<DayStatusOfDate[]>(response)
}

export type SummaryDay = {
  date: string
  status: DayStatus
  eaten: Macros
  planned: Macros
}

export type DiarySummary = {
  from: string
  to: string
  loggedDays: number
  plannedDays: number
  eatenTotal: Macros
  plannedTotal: Macros
  eatenAverage: Macros
  plannedAverage: Macros
  days: SummaryDay[]
}

export async function fetchSummary(from: string, to: string, signal: AbortSignal): Promise<DiarySummary> {
  const response = await send(`/api/diary/summary?from=${from}&to=${to}`, { signal })
  return readJson<DiarySummary>(response)
}

export async function fetchDay(date: string, signal: AbortSignal): Promise<DiaryDay> {
  const response = await send(`/api/diary/${date}`, { signal })
  return readJson<DiaryDay>(response)
}

export type FillOptions = {
  eaten?: boolean
  inPeriodOnly?: boolean
}

export async function fillDay(date: string, { eaten = false, inPeriodOnly = false }: FillOptions): Promise<DiaryDay | null> {
  const query = [eaten && 'eaten=true', inPeriodOnly && 'inPeriodOnly=true'].filter(Boolean).join('&')
  const response = await send(`/api/diary/${date}/plan${query && `?${query}`}`, { method: 'POST' })
  try {
    return await readJson<DiaryDay>(response)
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return null
    throw cause
  }
}

export async function addEntry(date: string, entry: NewEntry): Promise<DiaryEntry> {
  const response = await send(`/api/diary/${date}/entries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  })
  return readJson<DiaryEntry>(response)
}

export async function changeEntry(id: string, change: EntryChange): Promise<DiaryEntry> {
  const response = await send(`/api/diary/entries/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(change),
  })
  return readJson<DiaryEntry>(response)
}

export async function markMealEaten(date: string, mealName: string, eaten: boolean): Promise<DiaryDay> {
  const response = await send(`/api/diary/${date}/meals/eaten`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mealName, eaten }),
  })
  return readJson<DiaryDay>(response)
}

export async function removeEntry(id: string): Promise<void> {
  const response = await send(`/api/diary/entries/${id}`, { method: 'DELETE' })
  await ensureOk(response)
}

export type NewQuickEntry = {
  mealName: string
  name: string
  portions: number
  macros: Macros
}

export async function quickAddEntry(date: string, entry: NewQuickEntry): Promise<DiaryEntry> {
  const response = await send(`/api/diary/${date}/quick-entries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  })
  return readJson<DiaryEntry>(response)
}
