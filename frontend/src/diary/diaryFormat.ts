import { formatQuantity } from '../foods/formatNutrients.ts'
import type { DiaryEntry, Macros } from './diaryApi.ts'

export function planNote(entry: DiaryEntry): string | null {
  const { planned } = entry
  if (planned === null) return null
  const plannedQuantity = formatQuantity(planned.quantity, planned.measure)
  switch (entry.origin) {
    case 'ADJUSTED':
      return `Ajustado (plano: ${plannedQuantity})`
    case 'SWAPPED':
      return `Trocado (plano: ${planned.foodName}, ${plannedQuantity})`
    case 'SKIPPED':
      return `Pulado (plano: ${plannedQuantity})`
    default:
      return 'Planejado'
  }
}

export function progressOf(value: number, target: number): { percent: number; isOver: boolean } {
  if (target <= 0) return { percent: 0, isOver: false }
  return { percent: Math.min(100, (value / target) * 100), isOver: value > target }
}

export function followsPlan(entries: DiaryEntry[]): boolean {
  return entries.some((entry) => entry.planned !== null)
}

export function showsPlanDifference(entries: DiaryEntry[], kcalDifference: number): boolean {
  return followsPlan(entries) && Math.round(kcalDifference * 10) !== 0
}

export const MACRO_LABELS: { key: Exclude<keyof Macros, 'kcal'>; label: string }[] = [
  { key: 'protein', label: 'Proteína' },
  { key: 'carbohydrate', label: 'Carboidrato' },
  { key: 'fat', label: 'Gordura' },
]

export function markState(entries: DiaryEntry[]): boolean | 'indeterminate' | null {
  const markable = entries.filter((entry) => entry.origin !== 'SKIPPED')
  if (markable.length === 0) return null
  const eatenCount = markable.filter((entry) => entry.eaten).length
  if (eatenCount === markable.length) return true
  return eatenCount === 0 ? false : 'indeterminate'
}
