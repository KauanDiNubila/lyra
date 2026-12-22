import type { Weight } from './weightApi.ts'

const kilograms = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const signedKilograms = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })
const decimals = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
const longDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const shortDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })

export const MIN_KILOGRAMS = 20
export const MAX_KILOGRAMS = 500

export function formatKilograms(value: number): string {
  return `${kilograms.format(value)} kg`
}

export function formatChange(value: number): string {
  return signedKilograms.format(value)
}

export function formatDecimals(value: number): string {
  return decimals.format(value)
}

export function toFieldText(value: number): string {
  return value.toFixed(2)
}

export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return longDate.format(new Date(year, month - 1, day))
}

export function weightProblem(value: number | null): string | null {
  if (value === null) return null
  if (value < MIN_KILOGRAMS || value > MAX_KILOGRAMS) return `O peso precisa estar entre ${MIN_KILOGRAMS} e ${MAX_KILOGRAMS} kg.`
  if (!/^\d+(\.\d{1,2})?$/.test(String(value))) return 'Use no máximo duas casas decimais.'
  return null
}

export type WeightFormState = 'new' | 'replacing' | 'unchanged' | 'queued' | 'confirmed'

type WeightForm = {
  kilograms: number | null
  existing: Weight | undefined
  isQueued: boolean
  isConfirmed: boolean
}

export function weightFormState({ kilograms, existing, isQueued, isConfirmed }: WeightForm): WeightFormState {
  if (isConfirmed) return 'confirmed'
  if (!existing) return 'new'
  if (existing.kilograms !== kilograms) return 'replacing'
  return isQueued ? 'queued' : 'unchanged'
}

export type WeightRow = Weight & { change: string | null }

export function newestFirst(weights: Weight[]): WeightRow[] {
  return weights
    .map((weight, index) => {
      const previous = weights[index - 1]
      const change = previous ? `${formatChange(weight.kilograms - previous.kilograms)} kg` : null
      return { ...weight, change }
    })
    .reverse()
}

export function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return shortDate.format(new Date(year, month - 1, day)).replace(' de ', ' ').replace('.', '')
}

export function roundToHundredth(value: number): number {
  return Math.round(value * 100) / 100
}
