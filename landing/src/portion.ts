export const PLANNED_GRAMS = 150
export const CHANGED_GRAMS = 250
export const MIN_GRAMS = 50
export const MAX_GRAMS = 350
export const GRAM_STEP = 10
export const PLANNED_KCAL = 2100
export const PLANNED_LUNCH_KCAL = 620
const RICE_KCAL_PER_100_GRAMS = 128

export function riceKcal(grams: number): number {
  return Math.round((grams * RICE_KCAL_PER_100_GRAMS) / 100)
}

export function changeKcal(grams: number): number {
  return riceKcal(grams) - riceKcal(PLANNED_GRAMS)
}

export function dayKcal(grams: number): number {
  return PLANNED_KCAL + changeKcal(grams)
}

export function gramsOnTheWay(grams: number, amount: number): number {
  const raw = PLANNED_GRAMS + (grams - PLANNED_GRAMS) * amount
  return Math.round(raw / GRAM_STEP) * GRAM_STEP
}

export function bendOf(grams: number): number {
  return (grams - PLANNED_GRAMS) / (MAX_GRAMS - PLANNED_GRAMS)
}

export function gramsAfterDrag(grams: number, moved: number, pixelsForFullBend: number): number {
  const raw = grams + (moved / pixelsForFullBend) * (MAX_GRAMS - PLANNED_GRAMS)
  const stepped = Math.round(raw / GRAM_STEP) * GRAM_STEP
  return Math.min(Math.max(stepped, MIN_GRAMS), MAX_GRAMS)
}
