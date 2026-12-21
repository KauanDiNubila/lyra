import { monthBounds, shiftDay, weekOf, type ISODateString } from '../diary/dates.ts'
import type { Weight } from './weightApi.ts'

export function weeksOfMonth(month: Date): ISODateString[][] {
  const { first, last } = monthBounds(month)
  const weeks: ISODateString[][] = []
  for (let day = weekOf(first)[0]; day <= last; day = shiftDay(day, 7)) weeks.push(weekOf(day))
  return weeks
}

const RECENT_DAYS = 7

export function oldestBaselineFor(periodStart: string): ISODateString {
  return shiftDay(periodStart, -RECENT_DAYS)
}

export function changeBetween(oldestFirst: Weight[], first: string, last: string, oldestBaseline = oldestBaselineFor(first)): number | null {
  const inRange = oldestFirst.filter((weight) => weight.date >= first && weight.date <= last)
  const end = inRange.at(-1)
  if (!end) return null
  const previous = oldestFirst.findLast((weight) => weight.date < first)
  const start = previous && previous.date >= oldestBaseline ? previous : inRange[0]
  return start === end ? null : end.kilograms - start.kilograms
}
