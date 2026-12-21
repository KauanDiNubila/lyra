import type { Food, Measure, MeasurementUnit, Quantity } from './foodApi.ts'

const oneDecimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

export const unitLabels: Record<MeasurementUnit, string> = {
  GRAM: 'g',
  MILLILITER: 'ml',
  PORTION: 'porção',
}

export function quantityLabel(unit: MeasurementUnit): string {
  return `Quantidade (${unitLabels[unit]})`
}

export function formatReference({ amount, unit }: Food['referenceAmount']): string {
  const separator = unit === 'PORTION' ? ' ' : ''
  const label = unit === 'PORTION' && amount > 1 ? 'porções' : unitLabels[unit]
  return `${oneDecimal.format(amount)}${separator}${label}`
}

export function measureCount(quantity: Quantity, measure: Measure): number {
  return quantity.amount / measure.amount
}

export function measureLabel(count: number, measure: Measure): string {
  return Number(count.toFixed(1)) > 1 ? measure.pluralName : measure.name
}

export function formatMeasureCount(quantity: Quantity, measure: Measure): string {
  const count = measureCount(quantity, measure)
  return `${oneDecimal.format(count)} ${measureLabel(count, measure)}`
}

export function formatQuantity(quantity: Quantity, measure: Measure | null | undefined): string {
  if (!measure) return formatReference(quantity)
  return `${formatMeasureCount(quantity, measure)} (${formatReference(quantity)})`
}

export type MacroValues = {
  kcal: number
  protein: number
  carbohydrate: number
  fat: number
}

export function formatMacroValues({ kcal, protein, carbohydrate, fat }: MacroValues): string {
  return [
    `${oneDecimal.format(kcal)} kcal`,
    `P ${oneDecimal.format(protein)} g`,
    `C ${oneDecimal.format(carbohydrate)} g`,
    `G ${oneDecimal.format(fat)} g`,
  ].join(' · ')
}

export function formatMacros(food: Food): string {
  return `${formatMacroValues(food.nutrients)} em ${formatReference(food.referenceAmount)}`
}

const signedOneDecimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, signDisplay: 'exceptZero' })

export function formatKcalDifference(kcal: number): string {
  return `${signedOneDecimal.format(kcal)} kcal`
}

export function formatGramsDifference(grams: number): string {
  return `${signedOneDecimal.format(grams)} g`
}

export function formatDecimal(value: number): string {
  return oneDecimal.format(value)
}

export function formatKcal(kcal: number): string {
  return `${oneDecimal.format(kcal)} kcal`
}

export function formatGrams(value: number): string {
  return `${oneDecimal.format(value)} g`
}
