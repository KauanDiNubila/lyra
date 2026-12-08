import { ensureOk, readJson, send } from '../http.ts'

export const MEASUREMENT_UNITS = ['GRAM', 'MILLILITER', 'PORTION'] as const

export type MeasurementUnit = (typeof MEASUREMENT_UNITS)[number]

export type Quantity = {
  amount: number
  unit: MeasurementUnit
}

export type Nutrients = {
  kcal: number
  protein: number
  carbohydrate: number
  fat: number
  fiber: number | null
  sodium: number | null
}

export type Measure = {
  name: string
  pluralName: string
  amount: number
}

export type HouseholdMeasure = Measure & {
  id: string
  own: boolean
}

export type Food = {
  id: string
  name: string
  source: 'TACO' | 'CUSTOM' | 'OPEN_FOOD_FACTS' | 'CATALOG'
  referenceAmount: Quantity
  nutrients: Nutrients
  measures?: HouseholdMeasure[]
}

export type NewFood = Omit<Food, 'id' | 'source' | 'measures'>

export async function searchFoods(query: string, signal: AbortSignal): Promise<Food[]> {
  const response = await send(`/api/foods?query=${encodeURIComponent(query)}`, { signal })
  return readJson<Food[]>(response)
}

export async function lookupBarcode(code: string): Promise<Food> {
  const response = await send(`/api/foods/barcode/${encodeURIComponent(code)}`)
  return readJson<Food>(response)
}

export async function createFood(food: NewFood): Promise<Food> {
  const response = await send('/api/foods', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(food),
  })
  return readJson<Food>(response)
}

export async function fetchMeasures(foodId: string, signal: AbortSignal): Promise<HouseholdMeasure[]> {
  const response = await send(`/api/foods/${foodId}/measures`, { signal })
  return readJson<HouseholdMeasure[]>(response)
}

export async function addMeasure(foodId: string, measure: Measure): Promise<HouseholdMeasure> {
  const response = await send(`/api/foods/${foodId}/measures`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(measure),
  })
  return readJson<HouseholdMeasure>(response)
}

export async function removeMeasure(foodId: string, measureId: string): Promise<void> {
  const response = await send(`/api/foods/${foodId}/measures/${measureId}`, { method: 'DELETE' })
  await ensureOk(response)
}
