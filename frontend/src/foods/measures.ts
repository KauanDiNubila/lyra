import type { Food, Measure } from './foodApi.ts'

export function toCount(amount: number, measure: Measure | null): number {
  return measure ? Number((amount / measure.amount).toFixed(2)) : amount
}

export function toAmount(count: number, measure: Measure | null): number {
  return measure ? Number((count * measure.amount).toFixed(4)) : count
}

export function isWholeOrHalf(count: number): boolean {
  return Number.isInteger(count * 2)
}

export function closestWholeOrHalf(amount: number, measure: Measure | null): number {
  if (!measure || isWholeOrHalf(toCount(amount, measure))) return amount
  return toAmount(Math.max(0.5, Math.round((amount / measure.amount) * 2) / 2), measure)
}

export function measureValue({ name, pluralName, amount }: Measure): Measure {
  return { name, pluralName, amount }
}

const SERVING_UTENSIL = /^(colher|xícara|copo|concha|escumadeira|prato|pedaço)/i

export function defaultQuantity(food: Food): { amount: number; measure: Measure | null } {
  const named = (name: string) => food.measures?.find((measure) => measure.name.toLowerCase() === name)
  const found =
    named('unidade') ??
    named('fatia') ??
    named('lata') ??
    named('garrafa') ??
    food.measures?.find((measure) => !SERVING_UTENSIL.test(measure.name))
  if (!found) return { amount: food.referenceAmount.amount, measure: null }
  return { amount: found.amount, measure: measureValue(found) }
}

export function switchMeasure(amount: number, measure: Measure | null): number {
  if (!measure || amount === 0) return amount
  return toAmount(Math.max(1, Math.round(amount / measure.amount)), measure)
}

export function sameMeasure(first: Measure | null | undefined, second: Measure | null | undefined): boolean {
  return (first?.name.toLowerCase() ?? null) === (second?.name.toLowerCase() ?? null)
}
