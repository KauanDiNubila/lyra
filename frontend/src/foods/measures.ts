import type { Measure } from './foodApi.ts'

export function toCount(amount: number, measure: Measure | null): number {
  return measure ? Number((amount / measure.amount).toFixed(2)) : amount
}

export function toAmount(count: number, measure: Measure | null): number {
  return measure ? Number((count * measure.amount).toFixed(4)) : count
}

export function sameMeasure(first: Measure | null | undefined, second: Measure | null | undefined): boolean {
  return (first?.name.toLowerCase() ?? null) === (second?.name.toLowerCase() ?? null)
}
