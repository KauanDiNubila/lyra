import { pendingWrites } from '../offline/pendingWrites.ts'
import type { Weight } from './weightApi.ts'

export function withPendingWeights(weights: Weight[]): Weight[] {
  const pending = pendingWrites().flatMap((write) => (write.kind === 'weight' ? [write] : []))
  if (pending.length === 0) return weights
  const dates = new Set(pending.map((write) => write.date))
  return [
    ...weights.filter((weight) => !dates.has(weight.date)),
    ...pending.map(({ date, kilograms }) => ({ date, kilograms })),
  ].sort((a, b) => a.date.localeCompare(b.date))
}
