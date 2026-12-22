import { pendingWrites } from '../offline/pendingWrites.ts'
import type { Weight } from './weightApi.ts'

function pendingWeights(): Weight[] {
  return pendingWrites().flatMap((write) =>
    write.kind === 'weight' ? [{ date: write.date, kilograms: write.kilograms }] : [])
}

export function isWeightPending(date: string): boolean {
  return pendingWeights().some((weight) => weight.date === date)
}

export function withWeight(weights: Weight[], added: Weight): Weight[] {
  return [...weights.filter((weight) => weight.date !== added.date), added]
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function withPendingWeights(weights: Weight[]): Weight[] {
  return pendingWeights().reduce(withWeight, weights)
}
