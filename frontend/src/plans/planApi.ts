import { downloadFile, ensureOk, readJson, send } from '../http.ts'
import type { Measure, Nutrients, Quantity } from '../foods/foodApi.ts'

export type Targets = {
  kcal: number
  protein: number
  carbohydrate: number
  fat: number
}

export type PlanSummary = {
  id: string
  name: string
  active: boolean
}

export type PlanAlternative = {
  foodId: string
  foodName: string
  quantity: Quantity
  measure?: Measure | null
  referenceAmount?: Quantity
  nutrients?: Nutrients
}

export type PlanItem = PlanAlternative & {
  alternatives: PlanAlternative[]
}

export type PlanMeal = {
  name: string
  time: string | null
  items: PlanItem[]
  notes?: string | null
}

export type Plan = PlanSummary & {
  startsOn: string | null
  endsOn: string | null
  targets: Targets
  meals: PlanMeal[]
}

export type PlanRequest = {
  name: string
  startsOn: string | null
  endsOn: string | null
  targets: Targets
  meals: {
    name: string
    time: string | null
    notes: string | null
    items: {
      foodId: string
      quantity: Quantity
      measure: Measure | null
      alternatives: { foodId: string; quantity: Quantity; measure: Measure | null }[]
    }[]
  }[]
}

export async function fetchPlans(signal: AbortSignal): Promise<PlanSummary[]> {
  const response = await send('/api/plans', { signal })
  return readJson<PlanSummary[]>(response)
}

export async function fetchPlan(id: string, signal: AbortSignal): Promise<Plan> {
  const response = await send(`/api/plans/${id}`, { signal })
  return readJson<Plan>(response)
}

export async function createPlan(request: PlanRequest): Promise<Plan> {
  const response = await send('/api/plans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  return readJson<Plan>(response)
}

export async function replacePlan(id: string, request: PlanRequest): Promise<Plan> {
  const response = await send(`/api/plans/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  return readJson<Plan>(response)
}

export async function activatePlan(id: string): Promise<Plan> {
  const response = await send(`/api/plans/${id}/activation`, { method: 'POST' })
  return readJson<Plan>(response)
}

export async function deletePlan(id: string): Promise<void> {
  const response = await send(`/api/plans/${id}`, { method: 'DELETE' })
  await ensureOk(response)
}

export function planFileName(name: string): string {
  const safeName = name.replace(/[\\/:*?"<>|]+/g, '-').replace(/^[\s-]+|[\s-]+$/g, '')
  return `${safeName || 'plano'}.json`
}

export async function downloadPlanFile(plan: PlanSummary): Promise<void> {
  await downloadFile(`/api/plans/${plan.id}/export`, planFileName(plan.name))
}

export function parsePlanFile(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('O texto não é um arquivo de plano válido. Cole o JSON completo, do primeiro { ao último }.')
  }
}

export async function importPlan(file: unknown): Promise<Plan> {
  const response = await send('/api/plans/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(file),
  })
  return readJson<Plan>(response)
}
