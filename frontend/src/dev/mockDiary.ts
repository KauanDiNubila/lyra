import { shiftDay, todayIso } from '../diary/dates.ts'
import type { DayStatus, DayStatusOfDate, DiaryDay, DiaryEntry, DiarySummary, EntryChange, Macros, Meal, NewEntry, NewQuickEntry, Origin } from '../diary/diaryApi.ts'
import { markState } from '../diary/diaryFormat.ts'
import type { Food, HouseholdMeasure, Measure, Quantity } from '../foods/foodApi.ts'
import { activePlan, MOCK_PLAN, planCovers, type MockPlan, type PlanItem } from './mockPlans.ts'

export type StoredEntry = {
  id: string
  date: string
  mealName: string
  foodId: string
  quantity: Quantity
  measure?: Measure | null
  planned: PlanItem | null
  eaten: boolean
}

export type DiaryState = {
  foods: Food[]
  plans: MockPlan[]
  entries: StoredEntry[]
  measures?: Record<string, HouseholdMeasure[]>
}

export const MOCK_MEASURES: Record<string, HouseholdMeasure[]> = {
  banana: [{ id: 'banana-unit', name: 'unidade', pluralName: 'unidades', amount: 75, own: false }],
  egg: [{ id: 'egg-unit', name: 'unidade', pluralName: 'unidades', amount: 50, own: false }],
  rice: [
    { id: 'rice-spoon', name: 'colher de sopa', pluralName: 'colheres de sopa', amount: 25, own: false },
    { id: 'rice-scoop', name: 'escumadeira', pluralName: 'escumadeiras', amount: 85, own: false },
  ],
}

function food(id: string, name: string, unit: Quantity['unit'], kcal: number, protein: number, carbohydrate: number, fat: number): Food {
  const referenceAmount = unit === 'PORTION' ? { amount: 1, unit } : { amount: 100, unit }
  return { id, name, source: 'TACO', referenceAmount, nutrients: { kcal, protein, carbohydrate, fat, fiber: null, sodium: null } }
}

export const MOCK_FOODS: Food[] = [
  food('oats', 'Aveia em flocos', 'GRAM', 394, 13.9, 66.6, 8.5),
  food('banana', 'Banana prata', 'GRAM', 98, 1.3, 26, 0.1),
  food('egg', 'Ovo cozido', 'GRAM', 146, 13.3, 0.6, 9.5),
  food('rice', 'Arroz branco cozido (tipo 1)', 'GRAM', 128, 2.5, 28.1, 0.2),
  food('beans', 'Feijão carioca cozido', 'GRAM', 76, 4.8, 13.6, 0.5),
  food('chicken', 'Peito de frango grelhado', 'GRAM', 159, 32, 0, 2.5),
  food('fish', 'Tilápia grelhada', 'GRAM', 128, 26, 0, 2.7),
  food('salad', 'Alface crespa', 'GRAM', 11, 1.3, 1.7, 0.2),
  food('yogurt', 'Iogurte natural', 'GRAM', 51, 4.1, 1.9, 3),
  food('chocolate', 'Chocolate ao leite', 'GRAM', 540, 7.2, 59.6, 30.3),
  food('potato', 'Batata inglesa cozida', 'GRAM', 52, 1.2, 11.9, 0),
  food('pasta', 'Macarrão cozido', 'GRAM', 158, 5.8, 30.9, 0.9),
  food('bread', 'Pão de forma integral', 'GRAM', 253, 9.4, 49.9, 3.7),
  food('tapioca', 'Goma de tapioca', 'GRAM', 240, 0, 60, 0),
  food('apple', 'Maçã fuji', 'GRAM', 56, 0.3, 15.2, 0),
  food('papaya', 'Mamão formosa', 'GRAM', 45, 0.8, 11.6, 0.1),
  food('cottage', 'Queijo cottage', 'GRAM', 98, 11, 3.4, 4.3),
  food('lentils', 'Lentilha cozida', 'GRAM', 93, 6.3, 16.3, 0.5),
  food('beef', 'Patinho grelhado', 'GRAM', 219, 35.9, 0, 7.3),
  food('milk', 'Leite desnatado', 'GRAM', 35, 3.4, 4.9, 0.1),
  food('sweetpotato', 'Batata doce cozida', 'GRAM', 77, 0.6, 18.4, 0.1),
]

let nextId = 1

function fromPlan(date: string, plan: MockPlan, eaten: boolean): StoredEntry[] {
  return plan.meals.flatMap((meal) =>
    meal.items.map((item) => ({
      id: `entry-${nextId++}`,
      date,
      mealName: meal.name,
      foodId: item.foodId,
      quantity: item.quantity,
      measure: item.measure ?? null,
      planned: item,
      eaten,
    })),
  )
}

export function seedEntries(today = todayIso()): StoredEntry[] {
  const yesterday = shiftDay(today, -1)
  return fromPlan(yesterday, MOCK_PLAN, true)
    .map((entry) => {
      if (entry.mealName === 'Almoço' && entry.foodId === 'rice') return { ...entry, quantity: { amount: 220, unit: 'GRAM' as const } }
      if (entry.mealName === 'Lanche') return { ...entry, quantity: { amount: 0, unit: 'GRAM' as const } }
      if (entry.mealName === 'Jantar' && entry.foodId === 'fish') return { ...entry, foodId: 'chicken', quantity: { amount: 130, unit: 'GRAM' as const } }
      return entry
    })
    .concat({ id: `entry-${nextId++}`, date: yesterday, mealName: 'Lanche', foodId: 'chocolate', quantity: { amount: 25, unit: 'GRAM' }, planned: null, eaten: true })
}

const zero: Macros = { kcal: 0, protein: 0, carbohydrate: 0, fat: 0 }

function add(a: Macros, b: Macros): Macros {
  return { kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbohydrate: a.carbohydrate + b.carbohydrate, fat: a.fat + b.fat }
}

function subtract(a: Macros, b: Macros): Macros {
  return add(a, { kcal: -b.kcal, protein: -b.protein, carbohydrate: -b.carbohydrate, fat: -b.fat })
}

function sum(list: Macros[]): Macros {
  return list.reduce(add, zero)
}

function macrosOf(item: Food, quantity: Quantity): Macros {
  const factor = quantity.amount / item.referenceAmount.amount
  const { kcal, protein, carbohydrate, fat } = item.nutrients
  return { kcal: kcal * factor, protein: protein * factor, carbohydrate: carbohydrate * factor, fat: fat * factor }
}

function originOf(entry: StoredEntry): Origin {
  if (entry.planned === null) return 'EXTRA'
  if (entry.quantity.amount === 0) return 'SKIPPED'
  if (entry.foodId !== entry.planned.foodId) return 'SWAPPED'
  if (entry.quantity.amount !== entry.planned.quantity.amount) return 'ADJUSTED'
  return 'PLANNED'
}

function toEntry(state: DiaryState, entry: StoredEntry): DiaryEntry {
  const findFood = (id: string) => state.foods.find((item) => item.id === id)!
  const eaten = findFood(entry.foodId)
  const plannedFood = entry.planned ? findFood(entry.planned.foodId) : null
  return {
    id: entry.id,
    date: entry.date,
    mealName: entry.mealName,
    foodId: entry.foodId,
    foodName: eaten.name,
    quantity: entry.quantity,
    measure: entry.measure ?? null,
    macros: macrosOf(eaten, entry.quantity),
    origin: originOf(entry),
    eaten: entry.eaten,
    planned:
      entry.planned && plannedFood
        ? {
            foodId: plannedFood.id,
            foodName: plannedFood.name,
            quantity: entry.planned.quantity,
            measure: entry.planned.measure ?? null,
            macros: macrosOf(plannedFood, entry.planned.quantity),
          }
        : null,
    alternatives: (entry.planned?.alternatives ?? []).map((alternative) => {
      const option = findFood(alternative.foodId)
      return {
        foodId: option.id,
        foodName: option.name,
        quantity: alternative.quantity,
        measure: alternative.measure ?? null,
        macros: macrosOf(option, alternative.quantity),
      }
    }),
  }
}

function statusOf(entries: DiaryEntry[]): DayStatus {
  const state = markState(entries)
  if (state === true) return 'COMPLETE'
  return state === 'indeterminate' ? 'PARTIAL' : 'NOT_MARKED'
}

export function dayOf(state: DiaryState, date: string): DiaryDay {
  const entries = state.entries.filter((entry) => entry.date === date).map((entry) => toEntry(state, entry))
  const mealNames = [...new Set(entries.map((entry) => entry.mealName))]
  const meals: Meal[] = mealNames.map((name) => {
    const mealEntries = entries.filter((entry) => entry.mealName === name)
    const total = sum(mealEntries.map((entry) => entry.macros))
    const eatenTotal = sum(mealEntries.filter((entry) => entry.eaten).map((entry) => entry.macros))
    const plannedTotal = sum(mealEntries.map((entry) => entry.planned?.macros ?? zero))
    const notes = activePlan(state)?.meals.find((meal) => meal.name === name)?.notes
    return { name, notes, entries: mealEntries, total, eatenTotal, plannedTotal, differenceFromPlan: subtract(total, plannedTotal) }
  })
  const total = sum(meals.map((meal) => meal.total))
  const eatenTotal = sum(meals.map((meal) => meal.eatenTotal))
  const plannedTotal = sum(meals.map((meal) => meal.plannedTotal))
  const targets = activePlan(state)?.targets ?? null
  return {
    date,
    status: statusOf(entries),
    meals,
    total,
    eatenTotal,
    plannedTotal,
    differenceFromPlan: subtract(total, plannedTotal),
    targets,
    differenceFromTargets: targets ? subtract(total, targets) : null,
  }
}

export function dayStatuses(state: DiaryState, from: string, to: string): DayStatusOfDate[] {
  const dates = [...new Set(state.entries.map((entry) => entry.date))].filter((date) => date >= from && date <= to).sort()
  return dates.map((date) => ({ date, status: dayOf(state, date).status }))
}

function divide(macros: Macros, count: number): Macros {
  if (count === 0) return zero
  return { kcal: macros.kcal / count, protein: macros.protein / count, carbohydrate: macros.carbohydrate / count, fat: macros.fat / count }
}

export function summaryOf(state: DiaryState, from: string, to: string): DiarySummary {
  const days = dayStatuses(state, from, to).map(({ date }) => dayOf(state, date))
  const logged = days.filter((day) => day.status !== 'NOT_MARKED')
  const eatenTotal = sum(logged.map((day) => day.eatenTotal))
  const plannedTotal = sum(logged.map((day) => day.plannedTotal))
  const plannedDays = logged.filter((day) => day.meals.some((meal) => meal.entries.some((entry) => entry.planned !== null))).length
  return {
    from,
    to,
    loggedDays: logged.length,
    plannedDays,
    eatenTotal,
    plannedTotal,
    eatenAverage: divide(eatenTotal, logged.length),
    plannedAverage: divide(plannedTotal, plannedDays),
    days: days.map((day) => ({ date: day.date, status: day.status, eaten: day.eatenTotal, planned: day.plannedTotal })),
  }
}

export function fillFromPlan(state: DiaryState, date: string, eaten: boolean, inPeriodOnly: boolean): DiaryDay | null {
  if (state.entries.some((entry) => entry.date === date)) return dayOf(state, date)
  const plan = activePlan(state)
  if (plan === null) return null
  if (inPeriodOnly && !planCovers(plan, date)) return dayOf(state, date)
  state.entries = [...state.entries, ...fromPlan(date, plan, eaten)]
  return dayOf(state, date)
}

export function markMealStored(state: DiaryState, date: string, mealName: string, eaten: boolean): DiaryDay | null {
  if (!state.entries.some((entry) => entry.date === date && entry.mealName === mealName)) return null
  state.entries = state.entries.map((entry) => (entry.date === date && entry.mealName === mealName ? { ...entry, eaten } : entry))
  return dayOf(state, date)
}

export function changeStored(state: DiaryState, id: string, change: EntryChange): DiaryEntry | null {
  const stored = state.entries.find((entry) => entry.id === id)
  if (!stored) return null
  const updated = {
    ...stored,
    foodId: change.foodId ?? stored.foodId,
    quantity: change.quantity ?? stored.quantity,
    measure: change.quantity ? (change.measure ?? null) : stored.measure,
    mealName: change.mealName ?? stored.mealName,
    eaten: change.eaten ?? stored.eaten,
  }
  state.entries = state.entries.map((entry) => (entry.id === id ? updated : entry))
  return toEntry(state, updated)
}

export function removeStored(state: DiaryState, id: string): 'removed' | 'planned' | 'missing' {
  const stored = state.entries.find((entry) => entry.id === id)
  if (!stored) return 'missing'
  if (stored.planned) return 'planned'
  state.entries = state.entries.filter((entry) => entry.id !== id)
  return 'removed'
}

export const MOCK_BARCODES: Record<string, Food> = {
  '7896004000855': {
    id: 'pringles',
    name: 'Pringles Original',
    source: 'OPEN_FOOD_FACTS',
    referenceAmount: { amount: 100, unit: 'GRAM' },
    nutrients: { kcal: 536, protein: 4.3, carbohydrate: 51, fat: 34, fiber: 2.6, sodium: 530 },
  },
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

export function searchMockFoods(state: DiaryState, query: string): Food[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  return state.foods
    .filter((item) => terms.every((term) => normalize(item.name).includes(term)))
    .sort((a, b) => Number(b.source === 'CUSTOM') - Number(a.source === 'CUSTOM') || a.name.length - b.name.length)
    .slice(0, 20)
    .map((item) => ({ ...item, measures: (state.measures ?? MOCK_MEASURES)[item.id] ?? [] }))
}

export function lookupMockBarcode(state: DiaryState, code: string): Food | null {
  const found = MOCK_BARCODES[code]
  if (!found) return null
  if (!state.foods.some((item) => item.id === found.id)) state.foods = [...state.foods, found]
  return found
}

export function addStored(state: DiaryState, date: string, entry: NewEntry): DiaryEntry {
  const stored: StoredEntry = { id: `entry-${nextId++}`, date, mealName: entry.mealName, foodId: entry.foodId, quantity: entry.quantity, measure: entry.measure ?? null, planned: null, eaten: true }
  state.entries = [...state.entries, stored]
  return toEntry(state, stored)
}

export function quickAddStored(state: DiaryState, date: string, entry: NewQuickEntry): DiaryEntry {
  const custom: Food = {
    id: `custom-${nextId++}`,
    name: entry.name,
    source: 'CUSTOM',
    referenceAmount: { amount: 1, unit: 'PORTION' },
    nutrients: { ...entry.macros, fiber: null, sodium: null },
  }
  state.foods = [...state.foods, custom]
  return addStored(state, date, { foodId: custom.id, mealName: entry.mealName, quantity: { amount: entry.portions, unit: 'PORTION' } })
}
