import type { Plan, PlanSummary } from './planApi.ts'

export const cutting: Plan = {
  id: 'plan-1',
  name: 'Cutting',
  active: true,
  startsOn: null,
  endsOn: null,
  targets: { kcal: 2000, protein: 140, carbohydrate: 200, fat: 60 },
  meals: [
    {
      name: 'Almoço',
      time: '12:30:00',
      items: [
        {
          foodId: 'rice',
          foodName: 'Arroz, tipo 1, cozido',
          quantity: { amount: 150, unit: 'GRAM' },
          referenceAmount: { amount: 100, unit: 'GRAM' },
          nutrients: { kcal: 128, protein: 2, carbohydrate: 28, fat: 0.2, fiber: null, sodium: null },
          alternatives: [{ foodId: 'potato', foodName: 'Batata, inglesa, cozida', quantity: { amount: 400, unit: 'GRAM' }, referenceAmount: { amount: 100, unit: 'GRAM' }, nutrients: { kcal: 52, protein: 1, carbohydrate: 12, fat: 0, fiber: null, sodium: null } }],
        },
      ],
    },
    {
      name: 'Jantar',
      time: null,
      items: [{ foodId: 'milkshake', foodName: 'Milkshake de morango', quantity: { amount: 1, unit: 'PORTION' }, referenceAmount: { amount: 1, unit: 'PORTION' }, nutrients: { kcal: 300, protein: 8, carbohydrate: 50, fat: 7, fiber: null, sodium: null }, alternatives: [] }],
    },
  ],
}

export const bulking: Plan = { ...cutting, id: 'plan-2', name: 'Bulking', active: false }

export function summary({ id, name, active }: Plan): PlanSummary {
  return { id, name, active }
}
