import { ApiError } from '../http.ts'
import { cancelPendingWeight, pendingWrites } from '../offline/pendingWrites.ts'
import { deleteWeight, type Weight } from './weightApi.ts'

function pendingWeights(): Weight[] {
  return pendingWrites().flatMap((write) =>
    write.kind === 'weight' ? [{ date: write.date, kilograms: write.kilograms }] : [])
}

export function pendingWeightOn(date: string): Weight | undefined {
  return pendingWeights().find((weight) => weight.date === date)
}

export async function deleteWeightAndPending(date: string): Promise<void> {
  try {
    await deleteWeight(date)
  } catch (cause) {
    const wasNeverSent = cause instanceof ApiError && cause.status === 404 && pendingWeightOn(date) !== undefined
    if (!wasNeverSent) throw cause
  }
  cancelPendingWeight(date)
}

export function withWeight(weights: Weight[], added: Weight): Weight[] {
  return [...weights.filter((weight) => weight.date !== added.date), added]
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function withPendingWeights(weights: Weight[]): Weight[] {
  return pendingWeights().reduce(withWeight, weights)
}
