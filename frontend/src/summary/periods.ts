import { monthBounds, shiftDay, toDate, toIsoDate, weekOf, type ISODateString } from '../diary/dates.ts'

export type PeriodKind = 'week' | 'month'

export type Period = { kind: PeriodKind; from: ISODateString; to: ISODateString }

export function isPeriodKind(value: string): value is PeriodKind {
  return value === 'week' || value === 'month'
}

export function periodOf(kind: PeriodKind, isoDate: string): Period {
  if (kind === 'week') {
    const week = weekOf(isoDate)
    return { kind, from: week[0], to: week[6] }
  }
  const { first, last } = monthBounds(toDate(isoDate))
  return { kind, from: first, to: last }
}

export function shiftPeriod(period: Period, steps: number): Period {
  if (period.kind === 'week') return periodOf('week', shiftDay(period.from, 7 * steps))
  const first = toDate(period.from)
  return periodOf('month', toIsoDate(new Date(first.getFullYear(), first.getMonth() + steps, 1)))
}

export function datesOf(period: Period): ISODateString[] {
  const dates: ISODateString[] = []
  for (let date = period.from; date <= period.to; date = shiftDay(date, 1)) dates.push(date)
  return dates
}

export function includes(period: Period, isoDate: string): boolean {
  return period.from <= isoDate && isoDate <= period.to
}

const dayOnly = new Intl.DateTimeFormat('pt-BR', { day: 'numeric' })
const dayAndMonth = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })
const monthAndYear = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

export function periodLabel(period: Period): string {
  const from = toDate(period.from)
  const to = toDate(period.to)
  if (period.kind === 'month') {
    const text = monthAndYear.format(from)
    return text.charAt(0).toUpperCase() + text.slice(1)
  }
  const start = from.getMonth() === to.getMonth() ? dayOnly.format(from) : dayAndMonth.format(from)
  return `${start} a ${dayAndMonth.format(to)}`
}
