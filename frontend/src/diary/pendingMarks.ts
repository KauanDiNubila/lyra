import { pendingWrites } from '../offline/pendingWrites.ts'
import type { DiaryDay, DiaryEntry, Macros } from './diaryApi.ts'
import { markState } from './diaryFormat.ts'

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
  const state = markState(entries)
  if (state === true) return 'COMPLETE'
  return state === 'indeterminate' ? 'PARTIAL' : 'NOT_MARKED'
}

export function withPendingMarks(day: DiaryDay): DiaryDay {
  const writes = pendingWrites().filter((write) => write.date === day.date)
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
