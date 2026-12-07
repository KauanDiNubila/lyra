import { PLANNED_GRAMS, PLANNED_LUNCH_KCAL, riceKcal } from './portion.ts'

export const meals = [
  { name: 'Café da manhã', kcal: 480 },
  { name: 'Almoço', kcal: PLANNED_LUNCH_KCAL },
  { name: 'Lanche', kcal: 250 },
  { name: 'Jantar', kcal: 560 },
  { name: 'Ceia', kcal: 190 },
]

export const lunchItems = [
  { name: 'Arroz', grams: PLANNED_GRAMS, kcal: riceKcal(PLANNED_GRAMS) },
  { name: 'Feijão', grams: 200, kcal: 152 },
  { name: 'Frango grelhado', grams: 170, kcal: 270 },
  { name: 'Salada', grams: 50, kcal: 6 },
]
