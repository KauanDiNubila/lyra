export type ISODateString = `${number}-${number}-${number}`

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function toIsoDate(date: Date): ISODateString {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` as ISODateString
}

export function todayIso(now = new Date()): ISODateString {
  return toIsoDate(now)
}

export function shiftDay(isoDate: string, days: number): ISODateString {
  const [year, month, day] = isoDate.split('-').map(Number)
  return toIsoDate(new Date(year, month - 1, day + days))
}

export function weekOf(isoDate: string): ISODateString[] {
  const [year, month, day] = isoDate.split('-').map(Number)
  const daysSinceMonday = (new Date(year, month - 1, day).getDay() + 6) % 7
  const monday = shiftDay(isoDate, -daysSinceMonday)
  return [0, 1, 2, 3, 4, 5, 6].map((offset) => shiftDay(monday, offset))
}

const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
const dayOfMonth = new Intl.DateTimeFormat('pt-BR', { day: 'numeric' })
const fullDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
const monthYear = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

export function toDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatWeekday(isoDate: string): string {
  return weekday.format(toDate(isoDate)).replace('.', '')
}

export function formatFullDate(isoDate: string): string {
  return fullDate.format(toDate(isoDate))
}

export function formatDayOfMonth(isoDate: string): string {
  return dayOfMonth.format(toDate(isoDate))
}

export function formatMonth(date: Date): string {
  const text = monthYear.format(date)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function monthBounds(date: Date): { first: ISODateString; last: ISODateString } {
  return {
    first: toIsoDate(new Date(date.getFullYear(), date.getMonth(), 1)),
    last: toIsoDate(new Date(date.getFullYear(), date.getMonth() + 1, 0)),
  }
}
