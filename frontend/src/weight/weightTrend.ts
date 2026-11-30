import { shiftDay } from '../diary/dates.ts'
import type { Weight } from './weightApi.ts'

export const AVERAGE_DAYS = 7

export const PERIODS = [
  { key: '30', label: '30 dias', days: 30 },
  { key: '90', label: '90 dias', days: 90 },
  { key: 'all', label: 'Tudo', days: null },
] as const

export type PeriodKey = (typeof PERIODS)[number]['key']

export type TrendPoint = {
  date: string
  kilograms: number
  average: number
}

export function isPeriodKey(value: string): value is PeriodKey {
  return PERIODS.some((period) => period.key === value)
}

export function trendOf(weights: Weight[]): TrendPoint[] {
  const oldestFirst = [...weights].sort((a, b) => a.date.localeCompare(b.date))
  return oldestFirst.map((weight) => {
    const windowStart = shiftDay(weight.date, -(AVERAGE_DAYS - 1))
    const inWindow = oldestFirst.filter((other) => other.date >= windowStart && other.date <= weight.date)
    const sum = inWindow.reduce((total, other) => total + other.kilograms, 0)
    return { date: weight.date, kilograms: weight.kilograms, average: sum / inWindow.length }
  })
}

export function withinPeriod(points: TrendPoint[], period: PeriodKey, today: string): TrendPoint[] {
  const days = PERIODS.find((item) => item.key === period)?.days ?? null
  if (days === null) return points
  const firstDay = shiftDay(today, -(days - 1))
  return points.filter((point) => point.date >= firstDay)
}
