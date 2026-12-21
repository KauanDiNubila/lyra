import type { Macros } from '../diary/diaryApi.ts'
import type { Measure, Quantity } from '../foods/foodApi.ts'
import type { Plan, PlanRequest, PlanSummary } from '../plans/planApi.ts'
import type { DiaryState } from './mockDiary.ts'

type PlanQuantity = { foodId: string; quantity: Quantity; measure?: Measure | null }

export type PlanItem = PlanQuantity & { alternatives: PlanQuantity[] }

export type MockPlan = {
  id: string
  name: string
  active: boolean
  startsOn: string | null
  endsOn: string | null
  targets: Macros
  meals: { name: string; time: string | null; notes?: string | null; items: PlanItem[] }[]
}

export const MOCK_PLAN: MockPlan = {
  id: 'plan-1',
  name: 'Plano da nutricionista',
  active: true,
  startsOn: null,
  endsOn: null,
  targets: { kcal: 2000, protein: 140, carbohydrate: 220, fat: 60 },
  meals: [
    { name: 'Café da manhã', time: '07:30', notes: 'Comer devagar e beber um copo de água antes.', items: [{ foodId: 'oats', quantity: { amount: 40, unit: 'GRAM' }, alternatives: [{ foodId: 'bread', quantity: { amount: 50, unit: 'GRAM' }, measure: { name: 'fatia', pluralName: 'fatias', amount: 25 } }, { foodId: 'tapioca', quantity: { amount: 45, unit: 'GRAM' } }] }, { foodId: 'banana', quantity: { amount: 75, unit: 'GRAM' }, measure: { name: 'unidade', pluralName: 'unidades', amount: 75 }, alternatives: [{ foodId: 'apple', quantity: { amount: 130, unit: 'GRAM' }, measure: { name: 'unidade', pluralName: 'unidades', amount: 130 } }, { foodId: 'papaya', quantity: { amount: 180, unit: 'GRAM' } }] }, { foodId: 'egg', quantity: { amount: 100, unit: 'GRAM' }, measure: { name: 'unidade', pluralName: 'unidades', amount: 50 }, alternatives: [{ foodId: 'cottage', quantity: { amount: 120, unit: 'GRAM' } }] }] },
    { name: 'Almoço', time: '12:30', items: [{ foodId: 'rice', quantity: { amount: 150, unit: 'GRAM' }, alternatives: [{ foodId: 'potato', quantity: { amount: 370, unit: 'GRAM' } }, { foodId: 'pasta', quantity: { amount: 120, unit: 'GRAM' } }] }, { foodId: 'beans', quantity: { amount: 100, unit: 'GRAM' }, alternatives: [{ foodId: 'lentils', quantity: { amount: 90, unit: 'GRAM' } }] }, { foodId: 'chicken', quantity: { amount: 150, unit: 'GRAM' }, alternatives: [{ foodId: 'beef', quantity: { amount: 120, unit: 'GRAM' } }, { foodId: 'fish', quantity: { amount: 180, unit: 'GRAM' } }] }, { foodId: 'salad', quantity: { amount: 50, unit: 'GRAM' }, alternatives: [] }] },
    { name: 'Lanche', time: '16:00', items: [{ foodId: 'yogurt', quantity: { amount: 170, unit: 'GRAM' }, alternatives: [{ foodId: 'milk', quantity: { amount: 200, unit: 'GRAM' } }, { foodId: 'cottage', quantity: { amount: 80, unit: 'GRAM' } }] }] },
    { name: 'Jantar', time: '20:00', items: [{ foodId: 'rice', quantity: { amount: 100, unit: 'GRAM' }, alternatives: [{ foodId: 'sweetpotato', quantity: { amount: 150, unit: 'GRAM' } }, { foodId: 'potato', quantity: { amount: 240, unit: 'GRAM' } }] }, { foodId: 'fish', quantity: { amount: 150, unit: 'GRAM' }, alternatives: [{ foodId: 'chicken', quantity: { amount: 120, unit: 'GRAM' } }] }, { foodId: 'salad', quantity: { amount: 50, unit: 'GRAM' }, alternatives: [] }] },
  ],
}

export function planCovers(plan: MockPlan, date: string): boolean {
  return plan.startsOn !== null && date >= plan.startsOn && (plan.endsOn === null || date <= plan.endsOn)
}

export function activePlan(state: DiaryState): MockPlan | null {
  return state.plans.find((plan) => plan.active) ?? null
}

let nextPlanId = 100

export function listPlans(state: DiaryState): PlanSummary[] {
  return state.plans.map(({ id, name, active }) => ({ id, name, active }))
}

export function planOf(state: DiaryState, id: string): Plan | null {
  const plan = state.plans.find((item) => item.id === id)
  if (!plan) return null
  const detailsOf = (foodId: string) => {
    const food = state.foods.find((item) => item.id === foodId)
    return { foodName: food?.name ?? foodId, referenceAmount: food?.referenceAmount, nutrients: food?.nutrients }
  }
  return {
    ...plan,
    meals: plan.meals.map((meal) => ({
      ...meal,
      items: meal.items.map((item) => ({
        ...item,
        ...detailsOf(item.foodId),
        alternatives: item.alternatives.map((alternative) => ({ ...alternative, ...detailsOf(alternative.foodId) })),
      })),
    })),
  }
}

export function savePlan(state: DiaryState, id: string | null, request: PlanRequest): Plan | null {
  const existing = id === null ? null : state.plans.find((item) => item.id === id)
  if (id !== null && !existing) return null
  const saved: MockPlan = { id: existing?.id ?? `plan-${nextPlanId++}`, active: existing?.active ?? false, ...request }
  state.plans = existing ? state.plans.map((item) => (item.id === saved.id ? saved : item)) : [...state.plans, saved]
  return planOf(state, saved.id)
}

export function activate(state: DiaryState, id: string): Plan | null {
  if (!state.plans.some((item) => item.id === id)) return null
  state.plans = state.plans.map((item) => ({ ...item, active: item.id === id }))
  return planOf(state, id)
}

export function removePlan(state: DiaryState, id: string): boolean {
  const before = state.plans.length
  state.plans = state.plans.filter((item) => item.id !== id)
  return state.plans.length < before
}

type MockFileFood = { taco?: number; name?: string }
type MockFileQuantity = { food: MockFileFood; quantity: Quantity; measure?: Measure | null }
type MockFile = {
  version: number
  name: string
  targets: Macros
  meals: { name: string; time: string | null; notes?: string | null; items: (MockFileQuantity & { alternatives?: MockFileQuantity[] })[] }[]
}

export function planFileOf(state: DiaryState, id: string): MockFile | null {
  const plan = planOf(state, id)
  if (!plan) return null
  const fileFood = (foodId: string, name: string) => ({ taco: state.foods.findIndex((food) => food.id === foodId) + 1, name })
  return {
    version: 1,
    name: plan.name,
    targets: plan.targets,
    meals: plan.meals.map((meal) => ({
      name: meal.name,
      time: meal.time,
      notes: meal.notes,
      items: meal.items.map((item) => ({
        food: fileFood(item.foodId, item.foodName),
        quantity: item.quantity,
        measure: item.measure,
        alternatives: item.alternatives.map((alternative) => ({
          food: fileFood(alternative.foodId, alternative.foodName),
          quantity: alternative.quantity,
          measure: alternative.measure,
        })),
      })),
    })),
  }
}

export function importPlanFile(state: DiaryState, file: MockFile): Plan | string {
  if (file.version !== 1) return 'Only version 1 of the plan file is supported'
  const missing = file.meals.flatMap((meal) => meal.items.flatMap((item) => [item, ...(item.alternatives ?? [])]))
    .find(({ food }) => !food.taco || !state.foods[food.taco - 1])
  if (missing) return `The mock only imports the foods it knows by number: ${missing.food.name ?? JSON.stringify(missing.food)}`
  const foodId = (food: MockFileFood) => state.foods[food.taco! - 1].id
  const request: PlanRequest = {
    name: file.name,
    startsOn: null,
    endsOn: null,
    targets: file.targets,
    meals: file.meals.map((meal) => ({
      name: meal.name,
      time: meal.time,
      notes: meal.notes ?? null,
      items: meal.items.map((item) => ({
        foodId: foodId(item.food),
        quantity: item.quantity,
        measure: item.measure ?? null,
        alternatives: (item.alternatives ?? []).map((alternative) => ({
          foodId: foodId(alternative.food),
          quantity: alternative.quantity,
          measure: alternative.measure ?? null,
        })),
      })),
    })),
  }
  return savePlan(state, null, request)!
}
