import { changeEntry, markMealEaten, type DiaryDay, type DiaryEntry, type Macros } from '../diary/diaryApi.ts'
import { ApiError, NetworkError } from '../http.ts'
import { reloadAllResources } from '../useAsyncResource.ts'
import { recordWeight, type Weight } from '../weight/weightApi.ts'

export type PendingWrite =
  | { kind: 'entry-eaten'; date: string; entryId: string; eaten: boolean }
  | { kind: 'meal-eaten'; date: string; mealName: string; eaten: boolean }
  | { kind: 'weight'; date: string; kilograms: number }

const STORAGE_KEY = 'lyra:pending-writes'
const API_CACHE = 'lyra-api'

export function pendingWrites(): PendingWrite[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as PendingWrite[]
}

function store(writes: PendingWrite[]) {
  if (writes.length === 0) localStorage.removeItem(STORAGE_KEY)
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(writes))
}

function targetOf(write: PendingWrite): string {
  if (write.kind === 'entry-eaten') return `entry:${write.entryId}`
  if (write.kind === 'meal-eaten') return `meal:${write.date}:${write.mealName}`
  return `weight:${write.date}`
}

function enqueue(write: PendingWrite) {
  store([...pendingWrites().filter((queued) => targetOf(queued) !== targetOf(write)), write])
}

function drop(write: PendingWrite) {
  const sent = JSON.stringify(write)
  store(pendingWrites().filter((queued) => JSON.stringify(queued) !== sent))
}

function send(write: PendingWrite): Promise<unknown> {
  if (write.kind === 'entry-eaten') return changeEntry(write.entryId, { eaten: write.eaten })
  if (write.kind === 'meal-eaten') return markMealEaten(write.date, write.mealName, write.eaten)
  return recordWeight(write.date, write.kilograms)
}

export async function writeOrQueue(write: PendingWrite): Promise<void> {
  if (pendingWrites().length > 0) {
    enqueue(write)
    void flushPendingWrites()
    return
  }
  try {
    await send(write)
  } catch (cause) {
    if (!(cause instanceof NetworkError)) throw cause
    enqueue(write)
  }
}

let flushing: Promise<void> | null = null

export function flushPendingWrites(): Promise<void> {
  flushing ??= sendAll().finally(() => {
    flushing = null
  })
  return flushing
}

async function sendAll() {
  let isAnySent = false
  for (let write = pendingWrites()[0]; write; write = pendingWrites()[0]) {
    try {
      await send(write)
      isAnySent = true
    } catch (cause) {
      if (cause instanceof NetworkError) break
      if (!(cause instanceof ApiError)) throw cause
      if (cause.status >= 500) break
    }
    drop(write)
  }
  if (isAnySent) reloadAllResources()
}

export async function forgetOfflineData() {
  store([])
  if ('caches' in window) await caches.delete(API_CACHE)
}

function eatenTotalOf(entries: DiaryEntry[]): Macros {
  return entries
    .filter((entry) => entry.eaten)
    .reduce(
      (sum, { macros }) => ({
        kcal: sum.kcal + macros.kcal,
        protein: sum.protein + macros.protein,
        carbohydrate: sum.carbohydrate + macros.carbohydrate,
        fat: sum.fat + macros.fat,
      }),
      { kcal: 0, protein: 0, carbohydrate: 0, fat: 0 },
    )
}

function statusOf(entries: DiaryEntry[]): DiaryDay['status'] {
  const counted = entries.filter((entry) => entry.origin !== 'SKIPPED')
  const eaten = counted.filter((entry) => entry.eaten).length
  if (eaten === 0) return 'NOT_MARKED'
  return eaten === counted.length ? 'COMPLETE' : 'PARTIAL'
}

export function withPendingMarks(day: DiaryDay): DiaryDay {
  const writes = pendingWrites().filter((write) => write.date === day.date && write.kind !== 'weight')
  if (writes.length === 0) return day
  const isEaten = (entry: DiaryEntry) =>
    writes.reduce((eaten, write) => {
      if (write.kind === 'entry-eaten' && write.entryId === entry.id) return write.eaten
      if (write.kind === 'meal-eaten' && write.mealName === entry.mealName) return write.eaten
      return eaten
    }, entry.eaten)
  const meals = day.meals.map((meal) => {
    const entries = meal.entries.map((entry) => ({ ...entry, eaten: isEaten(entry) }))
    return { ...meal, entries, eatenTotal: eatenTotalOf(entries) }
  })
  const entries = meals.flatMap((meal) => meal.entries)
  return { ...day, meals, eatenTotal: eatenTotalOf(entries), status: statusOf(entries) }
}

export function withPendingWeights(weights: Weight[]): Weight[] {
  const pending = pendingWrites().flatMap((write) => (write.kind === 'weight' ? [write] : []))
  if (pending.length === 0) return weights
  const dates = new Set(pending.map((write) => write.date))
  return [
    ...weights.filter((weight) => !dates.has(weight.date)),
    ...pending.map(({ date, kilograms }) => ({ date, kilograms })),
  ].sort((a, b) => a.date.localeCompare(b.date))
}
