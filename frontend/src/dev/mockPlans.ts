import type { Plan, PlanRequest, PlanSummary } from '../plans/planApi.ts'
import type { DiaryState, MockPlan } from './mockDiary.ts'

let nextPlanId = 100

export function listPlans(state: DiaryState): PlanSummary[] {
  return state.plans.map(({ id, name, active }) => ({ id, name, active }))
}

export function planOf(state: DiaryState, id: string): Plan | null {
  const plan = state.plans.find((item) => item.id === id)
  if (!plan) return null
  const foodName = (foodId: string) => state.foods.find((food) => food.id === foodId)?.name ?? foodId
  return {
    ...plan,
    meals: plan.meals.map((meal) => ({
      ...meal,
      items: meal.items.map((item) => ({ ...item, foodName: foodName(item.foodId) })),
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
