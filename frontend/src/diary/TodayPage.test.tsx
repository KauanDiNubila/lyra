import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calls, fetchMock } from '../session/testSupport.ts'
import { followsPlan, progressOf, showsPlanDifference } from './diaryFormat.ts'
import type { DayStatusOfDate, DiaryDay } from './diaryApi.ts'
import { setDesktop, setWide } from '../mediaQueryTestSupport.ts'
import { TodayPage } from './TodayPage.tsx'
import { adjustedRice, emptyDay, jsonResponse, lunchRice, macros, planDay, skippedBeans, swappedChicken, zeroMacros, rice } from './testSupport.ts'

const TODAY = '2026-11-19'
const spoon = { name: 'colher', pluralName: 'colheres', amount: 25 }
const unit = { name: 'unidade', pluralName: 'unidades', amount: 45 }
const egg = { ...rice, id: 'egg', name: 'Ovo cozido', measures: [{ id: 'egg-unit', own: false, ...unit }] }

type Server = {
  day?: (date: string) => DiaryDay
  fill?: (path: string) => Response
  statuses?: DayStatusOfDate[]
}

function serve({ day = () => planDay, fill = () => jsonResponse(planDay), statuses = [] }: Server = {}) {
  fetchMock.mockImplementation(async (url, init) => {
    const path = String(url)
    const method = init?.method ?? 'GET'
    if (path.startsWith('/api/diary/days?')) return jsonResponse(statuses)
    if (path.startsWith('/api/foods?query=')) return jsonResponse([egg])
    if (path.endsWith('/measures')) return jsonResponse(path === '/api/foods/rice/measures' ? [{ id: 'm-spoon', own: false, ...spoon }] : [])
    if (path.includes('/plan') && method === 'POST') return fill(path)
    if (path.endsWith('/meals/eaten')) return jsonResponse(planDay)
    if (path.startsWith('/api/diary/entries/') && method === 'DELETE') return new Response(null, { status: 204 })
    if (path.startsWith('/api/diary/entries/')) return jsonResponse({})
    const date = path.replace('/api/diary/', '')
    return jsonResponse(day(date))
  })
}

function openEntry(name: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 19, 12))
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('progressOf', () => {
  it('caps the bar at the target and tells when it went over', () => {
    expect(progressOf(50, 200)).toEqual({ percent: 25, isOver: false })
    expect(progressOf(300, 200)).toEqual({ percent: 100, isOver: true })
    expect(progressOf(10, 0)).toEqual({ percent: 0, isOver: false })
  })
})

describe('followsPlan', () => {
  it('is true when any entry came from the plan, even with zero calories planned', () => {
    expect(followsPlan([lunchRice])).toBe(false)
    expect(followsPlan([lunchRice, { ...skippedBeans, planned: { ...skippedBeans.planned!, macros: zeroMacros } }])).toBe(true)
  })
})

describe('showsPlanDifference', () => {
  it('shows only a difference from the plan that does not round to zero on screen', () => {
    expect(showsPlanDifference([adjustedRice], 0.04)).toBe(false)
    expect(showsPlanDifference([adjustedRice], -0.04)).toBe(false)
    expect(showsPlanDifference([adjustedRice], 0.05)).toBe(true)
    expect(showsPlanDifference([lunchRice], 60)).toBe(false)
  })
})

describe('opening today', () => {
  it('fills an empty today from the plan and shows the meals', async () => {
    let isFilled = false
    serve({
      day: (date) => (isFilled ? planDay : emptyDay(date)),
      fill: () => {
        isFilled = true
        return jsonResponse(planDay)
      },
    })
    render(<TodayPage />)

    expect(await screen.findByRole('heading', { name: 'Almoço' })).toBeInTheDocument()
    expect(calls(`/api/diary/${TODAY}/plan`, 'POST')).toHaveLength(1)
    expect(screen.getByText('Ajustado (plano: 150g)')).toBeInTheDocument()
    expect(screen.getByText('Extra')).toBeInTheDocument()
  })

  it('points to the plan tab when there is no active plan', async () => {
    serve({ day: emptyDay, fill: () => jsonResponse({ status: 404, title: 'Not found', detail: 'No active plan' }, 404) })
    render(<TodayPage />)

    expect(await screen.findByText('Nenhum plano ativo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir para o plano' })).toHaveAttribute('href', '#plano')
  })

  it('explains a failure to load and tries again', async () => {
    serve()
    const answer = fetchMock.getMockImplementation()!
    let hasFailed = false
    fetchMock.mockImplementation(async (url, init) => {
      if (!hasFailed && String(url) === `/api/diary/${TODAY}`) {
        hasFailed = true
        throw new TypeError('Failed to fetch')
      }
      return answer(url, init)
    })
    render(<TodayPage />)

    expect(await screen.findByText('Não foi possível carregar o dia')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByRole('heading', { name: 'Almoço' })).toBeInTheDocument()
  })
})

describe('the notes of a meal', () => {
  it('shows what was written in the plan', async () => {
    const [first, ...others] = planDay.meals
    serve({ day: () => ({ ...planDay, meals: [{ ...first, notes: 'Comer devagar' }, ...others] }) })
    render(<TodayPage />)

    expect(await screen.findByText('Comer devagar')).toBeInTheDocument()
  })
})

describe('another day', () => {
  it('fills an empty past day inside the plan period as not eaten yet', async () => {
    serve({ day: (date) => (date === TODAY ? planDay : emptyDay(date)) })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    fireEvent.click(screen.getByRole('button', { name: 'quarta-feira, 18 de novembro' }))

    await waitFor(() => expect(calls('/api/diary/2026-11-18/plan?inPeriodOnly=true', 'POST')).toHaveLength(1))
    expect(screen.queryByRole('button', { name: 'Preencher com o plano' })).not.toBeInTheDocument()
  })

  it('fills an empty past day outside the plan period only when the user asks, as eaten', async () => {
    serve({
      day: (date) => (date === TODAY ? planDay : emptyDay(date)),
      fill: (path) => jsonResponse(path.includes('inPeriodOnly') ? emptyDay('2026-11-18') : planDay),
    })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    fireEvent.click(screen.getByRole('button', { name: 'quarta-feira, 18 de novembro' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Preencher com o plano' }))

    await waitFor(() => expect(calls('/api/diary/2026-11-18/plan?eaten=true', 'POST')).toHaveLength(1))
  })

  it('tells there is no active plan when opening an empty past day without one', async () => {
    serve({
      day: (date) => (date === TODAY ? planDay : emptyDay(date)),
      fill: () => jsonResponse({ status: 404, title: 'Not found', detail: 'No active plan' }, 404),
    })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    fireEvent.click(screen.getByRole('button', { name: 'quarta-feira, 18 de novembro' }))

    await waitFor(() => expect(calls('/api/diary/2026-11-18/plan?inPeriodOnly=true', 'POST')).toHaveLength(1))
    expect(await screen.findByText('Nenhum plano ativo')).toBeInTheDocument()
  })

  it('fills an empty future day as not eaten yet', async () => {
    serve({ day: (date) => (date === TODAY ? planDay : emptyDay(date)) })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    fireEvent.click(screen.getByRole('button', { name: 'sexta-feira, 20 de novembro' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Preencher com o plano' }))

    await waitFor(() => expect(calls('/api/diary/2026-11-20/plan', 'POST')).toHaveLength(1))
  })

  it('goes back to today', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Hoje' })

    fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(screen.getByRole('heading', { name: 'Diário' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Voltar para hoje' }))
    expect(screen.getByRole('heading', { name: 'Hoje' })).toBeInTheDocument()
  })
})

describe('switching days', () => {
  it('keeps the previous day on screen while the next one loads', async () => {
    let answerNextDay: (response: Response) => void = () => {}
    fetchMock.mockImplementation((url) => {
      if (String(url).startsWith('/api/diary/days?')) return Promise.resolve(jsonResponse([]))
      return String(url).endsWith('2026-11-20')
        ? new Promise<Response>((resolve) => (answerNextDay = resolve))
        : Promise.resolve(jsonResponse(planDay))
    })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    fireEvent.click(screen.getByRole('button', { name: 'sexta-feira, 20 de novembro' }))
    await waitFor(() => expect(calls('/api/diary/2026-11-20')).toHaveLength(1))

    expect(screen.getByRole('heading', { name: 'Almoço' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Carregando o dia')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Almoço' }).closest('[aria-busy]')).toHaveAttribute('aria-busy', 'true')

    answerNextDay(jsonResponse(emptyDay('2026-11-20')))

    expect(await screen.findByText('Nada registrado neste dia')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Almoço' })).not.toBeInTheDocument()
  })

  it('moves one day at a time and picks a day from the calendar on a wide screen', async () => {
    setWide(true)
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    fireEvent.click(screen.getByRole('button', { name: 'Próximo dia' }))
    expect(screen.getByText('sexta-feira, 20 de novembro')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /\b3 de novembro/ }))
    expect(screen.getByText('terça-feira, 3 de novembro')).toBeInTheDocument()
    await waitFor(() => expect(calls('/api/diary/2026-11-03')).toHaveLength(1))
  })

  it('marks in the calendar the days with the diet complete or partly eaten', async () => {
    setWide(true)
    serve({
      statuses: [
        { date: '2026-11-17', status: 'COMPLETE' },
        { date: '2026-11-18', status: 'PARTIAL' },
        { date: '2026-11-19', status: 'COMPLETE' },
      ],
    })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    expect(await screen.findByRole('button', { name: 'terça-feira, 17 de novembro, dieta completa' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'quarta-feira, 18 de novembro, dieta em parte' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'quinta-feira, 19 de novembro, hoje, dieta em parte' })).toBeInTheDocument()
    expect(calls('/api/diary/days?from=2026-11-01&to=2026-11-30')).toHaveLength(1)
  })

  it('says when the marks of the month could not be loaded', async () => {
    setWide(true)
    fetchMock.mockImplementation(async (url) =>
      String(url).startsWith('/api/diary/days?') ? new Response(null, { status: 500 }) : jsonResponse(planDay),
    )
    render(<TodayPage />)

    expect(await screen.findByText('Não foi possível carregar as marcas do mês.')).toBeInTheDocument()
  })
})

describe('changing an entry', () => {
  it('shows how a new quantity differs from the plan while typing', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    const preview = within(form).getByRole('status', { name: 'Prévia da mudança' })
    expect(preview).toHaveTextContent('320 kcal')

    fireEvent.change(within(form).getByLabelText('Quantidade (g)'), { target: { value: '200' } })

    expect(preview).toHaveTextContent('256 kcal')
    expect(preview).toHaveTextContent('+64 kcal em relação ao plano')
    expect(within(preview).getByText('Carboidrato').nextElementSibling).toHaveTextContent('+12,8 g')
    expect(within(preview).getByText('Proteína').nextElementSibling).toHaveTextContent('+6,4 g')

    fireEvent.change(within(form).getByLabelText('Quantidade (g)'), { target: { value: '150' } })
    expect(preview).toHaveTextContent('Igual ao plano')
    expect(within(preview).getByText('Carboidrato').nextElementSibling).toHaveTextContent('38,4 g')
    expect(within(preview).getByText('Carboidrato').nextElementSibling).not.toHaveTextContent('+')
  })

  it('steps the quantity by 1 g and never below zero', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    const amount = within(form).getByLabelText('Quantidade (g)')
    fireEvent.click(within(form).getByRole('button', { name: 'Mais 1 g' }))
    expect(amount).toHaveValue(251)
    expect(within(form).getByText('251').closest('[aria-hidden]')).not.toBeNull()

    fireEvent.change(amount, { target: { value: '12.25' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Mais 1 g' }))
    expect(amount).toHaveValue(13.25)
    fireEvent.change(amount, { target: { value: '2.3' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Menos 1 g' }))
    expect(amount).toHaveValue(1.3)

    fireEvent.change(amount, { target: { value: '0.5' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Menos 1 g' }))
    expect(amount).toHaveValue(0)
    expect(within(form).getByRole('button', { name: 'Menos 1 g' })).toBeDisabled()
  })

  it('shows the amount before the calories for an entry without a measure', async () => {
    serve({ day: () => ({ ...planDay, meals: [{ ...planDay.meals[0], entries: [adjustedRice] }, ...planDay.meals.slice(1)] }) })
    render(<TodayPage />)

    expect(await screen.findByRole('button', { name: /^Arroz/ })).toHaveTextContent('250g320 kcal')
  })

  it('opens a broken count of an old day in a valid one and refuses to type another', async () => {
    const brokenRice = { ...adjustedRice, quantity: { amount: 55, unit: 'GRAM' as const }, measure: spoon }
    serve({ day: () => ({ ...planDay, meals: [{ ...planDay.meals[0], entries: [brokenRice] }, ...planDay.meals.slice(1)] }) })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    const amount = within(form).getByLabelText('Quantidade (colheres)')
    expect(amount).toHaveValue(2)
    fireEvent.change(amount, { target: { value: '2.2' } })
    expect(amount).toHaveValue(2)
    fireEvent.click(within(form).getByRole('button', { name: 'Mais 1 colher' }))
    expect(amount).toHaveValue(3)

    fireEvent.change(amount, { target: { value: '1.5' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Menos 1 colher' }))
    expect(amount).toHaveValue(0.5)
  })

  it('counts an entry in its household measure and steps one measure at a time', async () => {
    const measuredRice = { ...adjustedRice, measure: spoon, planned: adjustedRice.planned && { ...adjustedRice.planned, measure: spoon } }
    serve({ day: () => ({ ...planDay, meals: [{ ...planDay.meals[0], entries: [measuredRice] }, ...planDay.meals.slice(1)] }) })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })
    expect(screen.getByRole('button', { name: /^Arroz/ })).toHaveTextContent('10 colheres250g · 320 kcal')

    openEntry('Arroz')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    expect(within(form).getByLabelText('Quantidade (colheres)')).toHaveValue(10)
    fireEvent.click(within(form).getByRole('button', { name: 'Mais 1 colher' }))
    expect(within(form).getByLabelText('Quantidade (colheres)')).toHaveValue(11)

    fireEvent.keyDown(within(form).getByRole('combobox', { name: 'Medida de Arroz, tipo 1, cozido' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('option', { name: 'g' }))
    expect(within(form).getByLabelText('Quantidade (g)')).toHaveValue(275)
    fireEvent.keyDown(within(form).getByRole('combobox', { name: 'Medida de Arroz, tipo 1, cozido' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('option', { name: 'colher (25 g)' }))
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(calls('/api/diary/entries/adjusted-rice', 'PATCH')).toHaveLength(1))
    expect(JSON.parse(String(calls('/api/diary/entries/adjusted-rice', 'PATCH')[0][1]?.body))).toEqual({
      quantity: { amount: 275, unit: 'GRAM' },
      measure: spoon,
    })
  })

  it('keeps the grams of an entry when its measure does not divide them evenly', async () => {
    const slice = { name: 'fatia', pluralName: 'fatias', amount: 30 }
    const bread = { ...adjustedRice, quantity: { amount: 80, unit: 'GRAM' as const }, measure: slice }
    serve({ day: () => ({ ...planDay, meals: [{ ...planDay.meals[0], entries: [bread] }, ...planDay.meals.slice(1)] }) })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    expect(within(form).getByLabelText('Quantidade (fatias)')).toHaveValue(2.5)

    fireEvent.keyDown(within(form).getByRole('combobox', { name: 'Medida de Arroz, tipo 1, cozido' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('option', { name: 'g' }))

    expect(within(form).getByLabelText('Quantidade (g)')).toHaveValue(80)
  })

  it('swaps to a searched food that has a unit starting at one unit', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    fireEvent.click(within(form).getByRole('button', { name: 'Trocar alimento' }))
    expect(await screen.findByRole('region', { name: 'Trocar alimento' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#hoje/trocar')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'ovo' } })
    fireEvent.click(await screen.findByRole('button', { name: /^Ovo cozido/ }))
    const swapped = await screen.findByRole('form', { name: 'Editar entrada' })
    expect(within(swapped).getByLabelText('Quantidade (unidades)')).toHaveValue(1)
    expect(within(swapped).getByText('= 45g')).toBeInTheDocument()
    fireEvent.click(within(swapped).getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(calls('/api/diary/entries/adjusted-rice', 'PATCH')).toHaveLength(1))
    expect(JSON.parse(String(calls('/api/diary/entries/adjusted-rice', 'PATCH')[0][1]?.body))).toEqual({
      foodId: 'egg',
      quantity: { amount: 45, unit: 'GRAM' },
      measure: unit,
    })
  })

  it('goes back to the entry when the swap is given up', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })
    openEntry('Arroz')
    fireEvent.click(await screen.findByRole('button', { name: 'Trocar alimento' }))

    fireEvent.click(await screen.findByRole('link', { name: `Voltar para ${adjustedRice.foodName}` }))

    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    expect(within(form).getByRole('heading', { name: adjustedRice.foodName })).toBeInTheDocument()
    expect(within(form).getByRole('button', { name: 'Salvar' })).toBeDisabled()
    expect(screen.queryByRole('region', { name: 'Trocar alimento' })).not.toBeInTheDocument()
  })

  it('forgets an undone swap when the search is opened again and given up', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })
    openEntry('Arroz')
    fireEvent.click(await screen.findByRole('button', { name: 'Trocar alimento' }))
    fireEvent.change(await screen.findByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'ovo' } })
    fireEvent.click(await screen.findByRole('button', { name: /^Ovo cozido/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Desfazer a troca' }))
    fireEvent.click(screen.getByRole('button', { name: 'Trocar alimento' }))

    fireEvent.click(await screen.findByRole('link', { name: `Voltar para ${adjustedRice.foodName}` }))

    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    expect(within(form).getByRole('heading', { name: adjustedRice.foodName })).toBeInTheDocument()
  })

  async function openSwapSearch() {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })
    openEntry('Arroz')
    fireEvent.click(await screen.findByRole('button', { name: 'Trocar alimento' }))
    fireEvent.change(await screen.findByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'ovo' } })
    return screen.findByRole('button', { name: /^Ovo cozido/ })
  }

  it('keeps an undone swap undone after going forward and back', async () => {
    fireEvent.click(await openSwapSearch())
    fireEvent.click(await screen.findByRole('button', { name: 'Desfazer a troca' }))

    window.history.forward()
    await screen.findByRole('region', { name: 'Trocar alimento' })
    window.history.back()

    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    expect(within(form).getByRole('heading', { name: adjustedRice.foodName })).toBeInTheDocument()
    expect(within(form).getByRole('button', { name: 'Salvar' })).toBeDisabled()
  })

  it('goes to the day instead of the search when the entry was closed', async () => {
    fireEvent.click(await openSwapSearch())
    await screen.findByRole('form', { name: 'Editar entrada' })
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    const moved = new Promise((resolve) => window.addEventListener('hashchange', resolve, { once: true }))
    window.history.forward()
    await moved

    await waitFor(() => expect(window.location.hash).toBe('#hoje'))
    expect(screen.queryByRole('region', { name: 'Trocar alimento' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Almoço' })).toBeInTheDocument()
  })

  it('leaves the search only once when a food is tapped twice', async () => {
    const result = await openSwapSearch()
    const goBack = vi.spyOn(window.history, 'back')

    fireEvent.click(result)
    fireEvent.click(result)

    await screen.findByRole('form', { name: 'Editar entrada' })
    expect(goBack).toHaveBeenCalledTimes(1)
  })

  it('shows the day when the swap address is opened without an entry', async () => {
    serve()
    window.history.replaceState(null, '', '/#hoje/trocar')
    render(<TodayPage />)

    expect(await screen.findByRole('heading', { name: 'Almoço' })).toBeInTheDocument()
    await waitFor(() => expect(window.location.hash).toBe('#hoje'))
  })

  it('saves a new quantity and reloads the day', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    const save = within(form).getByRole('button', { name: 'Salvar' })
    expect(save).toBeDisabled()
    fireEvent.change(within(form).getByLabelText('Quantidade (g)'), { target: { value: '180' } })
    fireEvent.click(save)

    await waitFor(() => expect(calls('/api/diary/entries/adjusted-rice', 'PATCH')).toHaveLength(1))
    expect(JSON.parse(String(calls('/api/diary/entries/adjusted-rice', 'PATCH')[0][1]?.body))).toEqual({
      quantity: { amount: 180, unit: 'GRAM' },
    })
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Editar entrada' })).not.toBeInTheDocument())
  })

  it('picks a substitution of the plan, shows its values and saves the swap', async () => {
    const potato = { foodId: 'potato', foodName: 'Batata, inglesa, cozida', quantity: { amount: 400, unit: 'GRAM' as const }, macros: macros(208) }
    const rice = { ...adjustedRice, alternatives: [potato] }
    serve({ day: () => ({ ...planDay, meals: [{ ...planDay.meals[0], entries: [rice] }, ...planDay.meals.slice(1)] }) })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    const options = within(form).getByRole('region', { name: 'Opções do plano' })
    expect(within(options).getAllByRole('button').map((button) => button.textContent)).toEqual([
      expect.stringMatching(/^Batata, inglesa, cozida/),
    ])
    fireEvent.click(within(options).getByRole('button', { name: /^Batata/ }))

    expect(within(options).getByRole('button', { name: /^Batata/ })).toHaveAttribute('aria-pressed', 'true')
    expect(within(form).getByRole('heading', { name: 'Batata, inglesa, cozida' })).toBeInTheDocument()
    expect(within(form).getByLabelText('Quantidade (g)')).toHaveValue(400)
    expect(within(form).getByRole('status', { name: 'Prévia da mudança' })).toHaveTextContent('208 kcal')
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(calls('/api/diary/entries/adjusted-rice', 'PATCH')).toHaveLength(1))
    expect(JSON.parse(String(calls('/api/diary/entries/adjusted-rice', 'PATCH')[0][1]?.body))).toEqual({
      foodId: 'potato',
      quantity: { amount: 400, unit: 'GRAM' },
    })
  })

  it('shows the amount of a substitution before its calories', async () => {
    const potato = { foodId: 'potato', foodName: 'Batata', quantity: { amount: 400, unit: 'GRAM' as const }, macros: macros(208) }
    const bread = {
      foodId: 'bread',
      foodName: 'Pão',
      quantity: { amount: 50, unit: 'GRAM' as const },
      measure: { name: 'fatia', pluralName: 'fatias', amount: 25 },
      macros: macros(125),
    }
    const rice = { ...adjustedRice, alternatives: [potato, bread] }
    serve({ day: () => ({ ...planDay, meals: [{ ...planDay.meals[0], entries: [rice] }, ...planDay.meals.slice(1)] }) })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')
    const options = within(await screen.findByRole('region', { name: 'Opções do plano' })).getAllByRole('button')

    expect(options.map((option) => option.textContent)).toEqual(['Batata400g208 kcal', 'Pão2 fatias50g · 125 kcal'])
  })

  it('offers the planned food back after a swap', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Jantar' })

    openEntry(swappedChicken.foodName)
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    fireEvent.click(within(form).getByRole('button', { name: /^Peixe/ }))
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(calls('/api/diary/entries/swapped-chicken', 'PATCH')).toHaveLength(1))
    expect(JSON.parse(String(calls('/api/diary/entries/swapped-chicken', 'PATCH')[0][1]?.body))).toEqual({
      foodId: 'fish',
      quantity: { amount: 100, unit: 'GRAM' },
    })
  })

  it('tells in the meal how many substitutions an entry eaten as planned has, and offers none to an extra', async () => {
    const asPlanned = { ...adjustedRice, quantity: adjustedRice.planned!.quantity, origin: 'PLANNED' as const }
    const alternatives = ['potato', 'pasta'].map((foodId) => ({ foodId, foodName: foodId, quantity: { amount: 100, unit: 'GRAM' as const }, macros: macros(100) }))
    serve({ day: () => ({ ...planDay, meals: [{ ...planDay.meals[0], entries: [{ ...asPlanned, alternatives }] }, ...planDay.meals.slice(1)] }) })
    render(<TodayPage />)

    expect(await screen.findByRole('button', { name: /^Arroz.*2 substituições/ })).toBeInTheDocument()
    openEntry('Maçã')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    expect(within(form).queryByRole('region', { name: 'Opções do plano' })).not.toBeInTheDocument()
  })

  it('skips an entry from the plan and offers no removal', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    expect(within(form).queryByRole('button', { name: 'Excluir' })).not.toBeInTheDocument()
    fireEvent.click(within(form).getByRole('button', { name: 'Pular' }))

    await waitFor(() => expect(calls('/api/diary/entries/adjusted-rice', 'PATCH')).toHaveLength(1))
    expect(JSON.parse(String(calls('/api/diary/entries/adjusted-rice', 'PATCH')[0][1]?.body))).toEqual({
      quantity: { amount: 0, unit: 'GRAM' },
    })
  })

  it('does not offer to skip an entry that is already skipped', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Feijão')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })

    expect(within(form).queryByRole('button', { name: 'Pular' })).not.toBeInTheDocument()
  })

  it('removes an extra only after the confirmation', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Maçã')
    const form = await screen.findByRole('form', { name: 'Editar entrada' })
    fireEvent.click(within(form).getByRole('button', { name: 'Excluir' }))
    expect(await screen.findByText('Excluir do diário?')).toBeInTheDocument()
    expect(calls('/api/diary/entries/snack-apple', 'DELETE')).toHaveLength(0)

    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(calls('/api/diary/entries/snack-apple', 'DELETE')).toHaveLength(1))
  })
})

describe('on a desktop', () => {
  it('opens the entry as a panel on the right', async () => {
    setDesktop(true)
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')

    expect(await screen.findByRole('dialog')).toHaveAttribute('data-side', 'right')
  })

  it('keeps the panel at the bottom on a phone', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    openEntry('Arroz')

    expect(await screen.findByRole('dialog')).toHaveAttribute('data-side', 'bottom')
  })
})

describe('on a wide screen', () => {
  const lunchAsPlanned: DiaryDay = {
    ...planDay,
    meals: planDay.meals.map((meal) =>
      meal.name === 'Almoço' ? { ...meal, plannedTotal: macros(320), differenceFromPlan: zeroMacros } : meal,
    ),
  }

  it('shows the day summary beside the meals and hides the plan line of a meal eaten as planned', async () => {
    setWide(true)
    serve({ day: () => lunchAsPlanned })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    expect(within(screen.getByLabelText('Resumo do dia')).getByText('faltam')).toBeInTheDocument()
    expect(screen.queryByText(/^Plano 320/)).not.toBeInTheDocument()
    expect(screen.getByText(/^Plano 196/)).toBeInTheDocument()
  })

  it('has no side summary on a narrower screen and hides the same plan line', async () => {
    serve({ day: () => lunchAsPlanned })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    expect(screen.queryByLabelText('Resumo do dia')).not.toBeInTheDocument()
    expect(screen.queryByText(/^Plano 320/)).not.toBeInTheDocument()
    expect(screen.getByText(/^Plano 196/)).toBeInTheDocument()
  })
})

describe('the week and the month on a narrower screen', () => {
  it('marks in the week the days with the diet complete or partly eaten', async () => {
    serve({
      statuses: [
        { date: '2026-11-17', status: 'COMPLETE' },
        { date: '2026-11-18', status: 'PARTIAL' },
      ],
    })
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    expect(await screen.findByRole('button', { name: 'terça-feira, 17 de novembro, dieta completa' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'quarta-feira, 18 de novembro, dieta em parte' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'quinta-feira, 19 de novembro, dieta em parte' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'sexta-feira, 20 de novembro' })).toBeInTheDocument()
    expect(calls('/api/diary/days?from=2026-11-16&to=2026-11-22')).toHaveLength(1)
  })

  it('opens the month in a sheet, picks a day and closes it', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    fireEvent.click(screen.getByRole('button', { name: 'Abrir o calendário' }))
    const sheet = await screen.findByRole('dialog', { name: 'Calendário' })
    fireEvent.click(within(sheet).getByRole('button', { name: 'terça-feira, 3 de novembro' }))

    expect(screen.getByText('terça-feira, 3 de novembro')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Calendário' })).not.toBeInTheDocument())
    await waitFor(() => expect(calls('/api/diary/2026-11-03')).toHaveLength(1))
  })

  it('has neither the week strip nor the calendar button on a wide screen', async () => {
    setWide(true)
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    expect(screen.queryByRole('navigation', { name: 'Dias' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abrir o calendário' })).not.toBeInTheDocument()
  })
})

describe('marking what was eaten on a wide screen', () => {
  it('counts only what was eaten in the summary and shows each meal as done, partly done or not', async () => {
    setWide(true)
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    expect(within(screen.getByLabelText('Resumo do dia')).getByText('1.750 kcal')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Almoço feita' })).toHaveAttribute('data-state', 'unchecked')
    expect(screen.getByRole('checkbox', { name: 'Jantar feita' })).toHaveAttribute('data-state', 'checked')
    expect(screen.queryByRole('checkbox', { name: 'Feijão comido' })).not.toBeInTheDocument()
  })

  it('marks one food as eaten and reloads the day', async () => {
    setWide(true)
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    fireEvent.click(screen.getByRole('checkbox', { name: 'Arroz, tipo 1, cozido comido' }))

    await waitFor(() => expect(calls('/api/diary/entries/adjusted-rice', 'PATCH')).toHaveLength(1))
    expect(JSON.parse(String(calls('/api/diary/entries/adjusted-rice', 'PATCH')[0][1]?.body))).toEqual({ eaten: true })
    await waitFor(() => expect(calls(`/api/diary/${TODAY}`)).toHaveLength(2))
  })

  it('keeps a mark made without internet and counts it in the summary', async () => {
    setWide(true)
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })
    const serveDay = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => {
      if (init?.method === 'PATCH') throw new TypeError('Failed to fetch')
      return serveDay(url, init)
    })

    fireEvent.click(screen.getByRole('checkbox', { name: 'Arroz, tipo 1, cozido comido' }))

    await waitFor(() =>
      expect(screen.getByRole('checkbox', { name: 'Arroz, tipo 1, cozido comido' })).toHaveAttribute('data-state', 'checked'),
    )
    expect(within(screen.getByLabelText('Resumo do dia')).getByText('1.430 kcal')).toBeInTheDocument()
    expect(screen.queryByText(/Sem conexão/)).not.toBeInTheDocument()
  })

  it('marks a whole meal at once', async () => {
    setWide(true)
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    fireEvent.click(screen.getByRole('checkbox', { name: 'Jantar feita' }))

    await waitFor(() => expect(calls(`/api/diary/${TODAY}/meals/eaten`, 'POST')).toHaveLength(1))
    expect(JSON.parse(String(calls(`/api/diary/${TODAY}/meals/eaten`, 'POST')[0][1]?.body))).toEqual({
      mealName: 'Jantar',
      eaten: false,
    })
  })

  it('counts only what was eaten in the summary on a narrower screen', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    const consumed = screen.getByText('Consumido').parentElement!
    expect(within(consumed).getByText('250 kcal')).toBeInTheDocument()
    expect(screen.queryByText('570 kcal')).not.toBeInTheDocument()
  })

  it('offers the same marks on a narrower screen', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })

    expect(screen.getByRole('checkbox', { name: 'Jantar feita' })).toHaveAttribute('data-state', 'checked')

    fireEvent.click(screen.getByRole('checkbox', { name: 'Arroz, tipo 1, cozido comido' }))

    await waitFor(() => expect(calls('/api/diary/entries/adjusted-rice', 'PATCH')).toHaveLength(1))
  })
})
