import type { EntryChange, NewEntry, NewQuickEntry } from '../diary/diaryApi.ts'
import type { Measure } from '../foods/foodApi.ts'
import type { PlanRequest } from '../plans/planApi.ts'
import type { User } from '../session/sessionApi.ts'
import type { Weight } from '../weight/weightApi.ts'
import { shiftDay, todayIso } from '../diary/dates.ts'
import {
  addStored,
  changeStored,
  dayOf,
  dayStatuses,
  fillFromPlan,
  markMealStored,
  lookupMockBarcode,
  MOCK_FOODS,
  MOCK_MEASURES,
  quickAddStored,
  removeStored,
  searchMockFoods,
  seedEntries,
  summaryOf,
  type DiaryState,
} from './mockDiary.ts'
import { activate, importPlanFile, listPlans, MOCK_PLAN, planFileOf, planOf, removePlan, savePlan } from './mockPlans.ts'

const DEMO_PICTURE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='%23e5e5e5'/><circle cx='32' cy='26' r='12' fill='%23121212'/><path d='M8 64c2-16 14-22 24-22s22 6 24 22z' fill='%23121212'/></svg>"

const USER: User = { id: 'mock-user', email: 'demo@lyra.app', name: 'Demo Lyra', pictureUrl: DEMO_PICTURE, hasCustomPicture: false }

type MockState = DiaryState & {
  signedIn: boolean
  weights: Weight[]
  customPicture?: string
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function problem(status: number, title: string, detail: string): Response {
  return json({ status, title, detail }, status)
}

function found(body: unknown): Response {
  return body === null ? problem(404, 'Not found', 'Plan not found') : json(body)
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export function createMockFetch(state: MockState): typeof fetch {
  return async (input, init) => {
    const path = String(input)
    const method = (init?.method ?? 'GET').toUpperCase()

    if (path === '/api/logout') {
      state.signedIn = false
      return new Response(null, { status: 204 })
    }
    if (!state.signedIn) return problem(401, 'Unauthorized', 'Sign in to use the API')

    if (path === '/api/me' && method === 'DELETE') {
      state.signedIn = false
      return new Response(null, { status: 204 })
    }
    if (path === '/api/me/picture' && method === 'PUT') {
      state.customPicture = await readAsDataUrl(init?.body as Blob)
      return new Response(null, { status: 204 })
    }
    if (path === '/api/me/picture' && method === 'DELETE') {
      state.customPicture = undefined
      return new Response(null, { status: 204 })
    }
    if (path === '/api/me') return json(state.customPicture ? { ...USER, pictureUrl: state.customPicture, hasCustomPicture: true } : USER)
    if (path === '/api/me/export') return json({ account: USER, weights: state.weights })

    if (path === '/api/weights') return json(state.weights)
    const weightDate = path.match(/^\/api\/weights\/(\d{4}-\d{2}-\d{2})$/)?.[1]
    if (weightDate && method === 'PUT') {
      const { kilograms } = JSON.parse(String(init?.body)) as { kilograms: number }
      const weight = { date: weightDate, kilograms }
      state.weights = [...state.weights.filter((item) => item.date !== weightDate), weight].sort((a, b) =>
        a.date.localeCompare(b.date),
      )
      return json(weight)
    }
    if (weightDate && method === 'DELETE') {
      if (!state.weights.some((item) => item.date === weightDate)) return problem(404, 'Not found', 'Weight not found')
      state.weights = state.weights.filter((item) => item.date !== weightDate)
      return new Response(null, { status: 204 })
    }

    if (path === '/api/plans' && method === 'GET') return json(listPlans(state))
    if (path === '/api/plans' && method === 'POST') return json(savePlan(state, null, JSON.parse(String(init?.body)) as PlanRequest), 201)
    if (path === '/api/plans/import' && method === 'POST') {
      const imported = importPlanFile(state, JSON.parse(String(init?.body)))
      return typeof imported === 'string' ? problem(400, 'Invalid input', imported) : json(imported, 201)
    }
    const exportPath = path.match(/^\/api\/plans\/([^/]+)\/export$/)
    if (exportPath && method === 'GET') return found(planFileOf(state, exportPath[1]))
    const planPath = path.match(/^\/api\/plans\/([^/]+)(\/activation)?$/)
    if (planPath) {
      const [, planId, activation] = planPath
      if (activation && method === 'POST') return found(activate(state, planId))
      if (method === 'GET') return found(planOf(state, planId))
      if (method === 'PUT') return found(savePlan(state, planId, JSON.parse(String(init?.body)) as PlanRequest))
      if (method === 'DELETE') return removePlan(state, planId) ? new Response(null, { status: 204 }) : problem(404, 'Not found', 'Plan not found')
    }

    if (path.startsWith('/api/foods?query=')) {
      return json(searchMockFoods(state, decodeURIComponent(path.slice('/api/foods?query='.length))))
    }
    const measuresPath = path.match(/^\/api\/foods\/([^/]+)\/measures(?:\/([^/]+))?$/)
    if (measuresPath) {
      const [, foodId, measureId] = measuresPath
      const measures = (state.measures ??= structuredClone(MOCK_MEASURES))
      const ofFood = measures[foodId] ?? []
      if (method === 'GET') return json(ofFood)
      if (method === 'POST') {
        const created = { ...(JSON.parse(String(init?.body)) as Measure), id: `measure-${Date.now()}`, own: true }
        measures[foodId] = [...ofFood, created].sort((first, second) => first.amount - second.amount)
        return json(created, 201)
      }
      if (method === 'DELETE') {
        if (!ofFood.some((measure) => measure.id === measureId && measure.own)) return problem(404, 'Not found', 'Household measure not found')
        measures[foodId] = ofFood.filter((measure) => measure.id !== measureId)
        return new Response(null, { status: 204 })
      }
    }
    const barcode = path.match(/^\/api\/foods\/barcode\/(\d+)$/)?.[1]
    if (barcode === '9999999999999') return problem(503, 'Service unavailable', 'Open Food Facts is unavailable')
    if (barcode) {
      const found = lookupMockBarcode(state, barcode)
      return found ? json(found) : problem(404, 'Not found', 'Product not found')
    }
    const newEntryDate = path.match(/^\/api\/diary\/(\d{4}-\d{2}-\d{2})\/(entries|quick-entries)$/)
    if (newEntryDate && method === 'POST') {
      const body = JSON.parse(String(init?.body))
      return newEntryDate[2] === 'entries'
        ? json(addStored(state, newEntryDate[1], body as NewEntry), 201)
        : json(quickAddStored(state, newEntryDate[1], body as NewQuickEntry), 201)
    }

    const range = path.match(/^\/api\/diary\/days\?from=(\d{4}-\d{2}-\d{2})&to=(\d{4}-\d{2}-\d{2})$/)
    if (range && method === 'GET') return json(dayStatuses(state, range[1], range[2]))
    const summaryRange = path.match(/^\/api\/diary\/summary\?from=(\d{4}-\d{2}-\d{2})&to=(\d{4}-\d{2}-\d{2})$/)
    if (summaryRange && method === 'GET') return json(summaryOf(state, summaryRange[1], summaryRange[2]))
    const diaryDate = path.match(/^\/api\/diary\/(\d{4}-\d{2}-\d{2})(\/plan)?(?:\?(.*))?$/)
    if (diaryDate && !diaryDate[2] && method === 'GET') return json(dayOf(state, diaryDate[1]))
    if (diaryDate && diaryDate[2] && method === 'POST') {
      const query = new URLSearchParams(diaryDate[3])
      const day = fillFromPlan(state, diaryDate[1], query.get('eaten') === 'true', query.get('inPeriodOnly') === 'true')
      return day ? json(day) : problem(404, 'Not found', 'There is no active plan')
    }
    const mealDate = path.match(/^\/api\/diary\/(\d{4}-\d{2}-\d{2})\/meals\/eaten$/)?.[1]
    if (mealDate && method === 'POST') {
      const { mealName, eaten } = JSON.parse(String(init?.body)) as { mealName: string; eaten: boolean }
      const day = markMealStored(state, mealDate, mealName, eaten)
      return day ? json(day) : problem(404, 'Not found', `No meal named ${mealName} on ${mealDate}`)
    }
    const entryId = path.match(/^\/api\/diary\/entries\/([^/]+)$/)?.[1]
    if (entryId && method === 'PATCH') {
      const entry = changeStored(state, entryId, JSON.parse(String(init?.body)) as EntryChange)
      return entry ? json(entry) : problem(404, 'Not found', 'Entry not found')
    }
    if (entryId && method === 'DELETE') {
      const result = removeStored(state, entryId)
      if (result === 'planned') return problem(400, 'Invalid input', 'Skip a planned entry instead of deleting it')
      if (result === 'missing') return problem(404, 'Not found', 'Entry not found')
      return new Response(null, { status: 204 })
    }

    return problem(404, 'Not found', `Mock has no ${method} ${path}`)
  }
}

function demoWeights(today: string): Weight[] {
  const days = Array.from({ length: 90 }, (_, index) => index).filter((index) => index % 3 !== 1)
  return days.map((index) => {
    const trend = 86 - (index / 89) * 4
    const daily = Math.sin(index * 1.7) * 0.6
    return { date: shiftDay(today, index - 89), kilograms: Math.round((trend + daily) * 10) / 10 }
  })
}

export function installMockApi(): void {
  window.fetch = createMockFetch({
    signedIn: true,
    foods: [...MOCK_FOODS],
    plans: [MOCK_PLAN],
    entries: seedEntries(),
    weights: demoWeights(todayIso()),
  })
}
