import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setDesktop } from '../mediaQueryTestSupport.ts'
import { calls, fetchMock } from '../session/testSupport.ts'
import { TodayPage } from './TodayPage.tsx'
import { jsonResponse, milkshake, nutella, planDay, rice, whopper } from './testSupport.ts'

function problem(status: number) {
  return jsonResponse({ status, title: 'Problem', detail: `Answered ${status}` }, status)
}

const unit = { name: 'unidade', pluralName: 'unidades', amount: 45 }
const egg = { ...rice, id: 'egg', name: 'Ovo cozido', measures: [{ id: 'egg-unit', own: false, ...unit }] }

function serve(barcode: () => Response = () => jsonResponse(nutella)) {
  fetchMock.mockImplementation(async (url, init) => {
    const path = String(url)
    const method = init?.method ?? 'GET'
    if (path.startsWith('/api/diary/days?')) return jsonResponse([])
    if (path.endsWith('/measures') && method === 'GET') return jsonResponse(path === '/api/foods/egg/measures' ? egg.measures : [])
    if (path.endsWith('/measures')) return jsonResponse({ id: 'egg-half', own: true, name: 'metade', pluralName: 'metades', amount: 22 }, 201)
    if (path.startsWith('/api/foods?query=nada')) return jsonResponse([])
    if (path.startsWith('/api/foods?query=whopper')) return jsonResponse([whopper])
    if (path.startsWith('/api/foods?query=ovo')) return jsonResponse([egg])
    if (path.startsWith('/api/foods?query=')) return jsonResponse([rice, milkshake])
    if (path.startsWith('/api/foods/barcode/')) return barcode()
    if (method === 'POST' || method === 'PATCH') return jsonResponse({}, 201)
    return jsonResponse(planDay)
  })
}

function body(path: string, method: string) {
  return JSON.parse(String(calls(path, method)[0][1]?.body))
}

async function openAddTo(meal: string) {
  render(<TodayPage />)
  fireEvent.click(await screen.findByRole('button', { name: `Adicionar em ${meal}` }))
  return screen.findByRole('dialog')
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 19, 12))
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  window.history.replaceState(null, '', '/')
  setDesktop(true)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('adding a food to a meal', () => {
  it('marks a food of the brand catalog and credits the brand tables', async () => {
    serve()
    const sheet = await openAddTo('Jantar')

    fireEvent.change(within(sheet).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'whopper' } })

    const item = await within(sheet).findByRole('button', { name: /^Whopper \(Burger King\)/ })
    expect(within(item).getByText('Marca')).toBeInTheDocument()
    expect(within(sheet).getByText(/tabelas nutricionais publicadas por cada marca/)).toBeInTheDocument()
  })

  it('keeps the focus on the search field when the close button is pressed, so the sheet does not shrink under the tap', async () => {
    serve()
    const sheet = await openAddTo('Jantar')

    const wasNotPrevented = fireEvent.mouseDown(within(sheet).getByRole('button', { name: 'Fechar' }))

    expect(wasNotPrevented).toBe(false)
  })

  it('keeps the last results on screen while the next search loads', async () => {
    serve()
    const sheet = await openAddTo('Jantar')
    const searchbox = within(sheet).getByRole('searchbox', { name: 'Buscar alimento' })

    fireEvent.change(searchbox, { target: { value: 'arroz' } })
    await within(sheet).findByRole('button', { name: /^Arroz, tipo 1, cozido/ })
    fireEvent.change(searchbox, { target: { value: 'whopper' } })

    expect(within(sheet).getByLabelText('Buscando alimentos')).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: /^Arroz, tipo 1, cozido/ })).toBeInTheDocument()
    await within(sheet).findByRole('button', { name: /^Whopper \(Burger King\)/ })
    expect(within(sheet).queryByRole('button', { name: /^Arroz, tipo 1, cozido/ })).not.toBeInTheDocument()
  })

  it('does not bring back old results after the search is cleared', async () => {
    serve()
    const sheet = await openAddTo('Jantar')
    const searchbox = within(sheet).getByRole('searchbox', { name: 'Buscar alimento' })

    fireEvent.change(searchbox, { target: { value: 'arroz' } })
    await within(sheet).findByRole('button', { name: /^Arroz, tipo 1, cozido/ })
    fireEvent.change(searchbox, { target: { value: '' } })
    fireEvent.change(searchbox, { target: { value: 'whopper' } })

    expect(within(sheet).queryByRole('button', { name: /^Arroz, tipo 1, cozido/ })).not.toBeInTheDocument()
    await within(sheet).findByRole('button', { name: /^Whopper \(Burger King\)/ })
  })

  it('searches, picks the food and logs it in the meal of the card', async () => {
    serve()
    const sheet = await openAddTo('Jantar')

    fireEvent.change(within(sheet).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'arroz' } })
    fireEvent.click(await within(sheet).findByRole('button', { name: /^Arroz, tipo 1, cozido/ }))
    fireEvent.change(within(sheet).getByLabelText('Quantidade (g)'), { target: { value: '120' } })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Adicionar ao dia' }))

    await waitFor(() => expect(calls('/api/diary/2026-11-19/entries', 'POST')).toHaveLength(1))
    expect(body('/api/diary/2026-11-19/entries', 'POST')).toEqual({
      foodId: 'rice',
      mealName: 'Jantar',
      quantity: { amount: 120, unit: 'GRAM' },
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('opens a food with a unit in one unit and rounds when switching back to it', async () => {
    serve()
    const sheet = await openAddTo('Jantar')

    fireEvent.change(within(sheet).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'ovo' } })
    fireEvent.click(await within(sheet).findByRole('button', { name: /^Ovo cozido/ }))
    expect(within(sheet).getByLabelText('Quantidade (unidades)')).toHaveValue(1)

    fireEvent.keyDown(within(sheet).getByRole('combobox', { name: 'Medida de Ovo cozido' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('option', { name: 'g' }))
    expect(within(sheet).getByLabelText('Quantidade (g)')).toHaveValue(45)
    fireEvent.change(within(sheet).getByLabelText('Quantidade (g)'), { target: { value: '100' } })
    fireEvent.keyDown(within(sheet).getByRole('combobox', { name: 'Medida de Ovo cozido' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('option', { name: 'unidade (45 g)' }))
    expect(within(sheet).getByLabelText('Quantidade (unidades)')).toHaveValue(2)
    fireEvent.click(within(sheet).getByRole('button', { name: 'Adicionar ao dia' }))

    await waitFor(() => expect(calls('/api/diary/2026-11-19/entries', 'POST')).toHaveLength(1))
    expect(body('/api/diary/2026-11-19/entries', 'POST')).toEqual({
      foodId: 'egg',
      mealName: 'Jantar',
      quantity: { amount: 90, unit: 'GRAM' },
      measure: unit,
    })
  })

  it('shows the weight and creates a new measure on Enter without adding the food', async () => {
    serve()
    const sheet = await openAddTo('Jantar')

    fireEvent.change(within(sheet).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'ovo' } })
    fireEvent.click(await within(sheet).findByRole('button', { name: /^Ovo cozido/ }))
    expect(within(sheet).getByText('= 45g')).toBeInTheDocument()
    fireEvent.keyDown(within(sheet).getByRole('combobox', { name: 'Medida de Ovo cozido' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('option', { name: 'Nova medida' }))
    fireEvent.change(within(sheet).getByLabelText('Nome'), { target: { value: 'metade' } })
    fireEvent.change(within(sheet).getByLabelText('Plural'), { target: { value: 'metades' } })
    fireEvent.change(within(sheet).getByLabelText('Quanto vale (g)'), { target: { value: '22' } })

    const notPrevented = fireEvent.keyDown(within(sheet).getByLabelText('Nome'), { key: 'Enter' })

    expect(notPrevented).toBe(false)
    await waitFor(() => expect(calls('/api/foods/egg/measures', 'POST')).toHaveLength(1))
    expect(calls('/api/diary/2026-11-19/entries', 'POST')).toHaveLength(0)
  })

  it('offers the quick add with the searched name when nothing is found', async () => {
    serve()
    const sheet = await openAddTo('Lanche')

    fireEvent.change(within(sheet).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'nada aqui' } })
    fireEvent.click(await within(sheet).findByRole('button', { name: 'Adicionar rápido' }))
    const form = await within(sheet).findByRole('form', { name: 'Adicionar rápido' })
    expect(within(form).getByLabelText('Nome')).toHaveValue('nada aqui')
    fireEvent.change(within(form).getByLabelText('Calorias (kcal)'), { target: { value: '150' } })
    fireEvent.change(within(form).getByLabelText('Proteína (g)'), { target: { value: '1.5' } })
    fireEvent.change(within(form).getByLabelText('Carboidrato (g)'), { target: { value: '14' } })
    fireEvent.change(within(form).getByLabelText('Gordura (g)'), { target: { value: '9.5' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Adicionar ao dia' }))

    await waitFor(() => expect(calls('/api/diary/2026-11-19/quick-entries', 'POST')).toHaveLength(1))
    expect(body('/api/diary/2026-11-19/quick-entries', 'POST')).toEqual({
      name: 'nada aqui',
      mealName: 'Lanche',
      portions: 1,
      macros: { kcal: 150, protein: 1.5, carbohydrate: 14, fat: 9.5 },
    })
  })

  it('suggests the meal of the hour from the add button', async () => {
    serve()
    render(<TodayPage />)
    await screen.findByRole('heading', { name: 'Almoço' })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByRole('combobox', { name: 'Refeição' })).toHaveTextContent('Almoço')
  })
})

describe('adding a food on a phone', () => {
  async function openPage() {
    setDesktop(false)
    render(<TodayPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Adicionar em Jantar' }))
    return screen.findByRole('region', { name: 'Adicionar ao diário' })
  }

  async function pickRice(page: HTMLElement) {
    fireEvent.change(within(page).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'arroz' } })
    fireEvent.click(await within(page).findByRole('button', { name: /^Arroz, tipo 1, cozido/ }))
    return screen.findByRole('dialog')
  }

  it('searches on its own page, asks the quantity in a sheet and goes back to the day', async () => {
    serve()
    const sheet = await pickRice(await openPage())

    expect(window.location.hash).toBe('#hoje/adicionar')
    fireEvent.change(within(sheet).getByLabelText('Quantidade (g)'), { target: { value: '120' } })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Adicionar ao dia' }))

    await waitFor(() => expect(calls('/api/diary/2026-11-19/entries', 'POST')).toHaveLength(1))
    expect(body('/api/diary/2026-11-19/entries', 'POST')).toMatchObject({ foodId: 'rice', mealName: 'Jantar' })
    await waitFor(() => expect(window.location.hash).toBe(''))
    expect(await screen.findByRole('button', { name: 'Adicionar em Jantar' })).toBeInTheDocument()
  })

  it('goes back in history from the back link, keeping the day where it was', async () => {
    serve()
    render(<TodayPage />)
    setDesktop(false)
    const button = await screen.findByRole('button', { name: 'Adicionar em Jantar' })
    document.documentElement.scrollTop = 400
    fireEvent.click(button)
    const page = await screen.findByRole('region', { name: 'Adicionar ao diário' })
    expect(document.documentElement.scrollTop).toBe(0)

    fireEvent.click(within(page).getByRole('link', { name: 'Voltar para o dia' }))

    await waitFor(() => expect(screen.queryByRole('region', { name: 'Adicionar ao diário' })).not.toBeInTheDocument())
    expect(window.location.hash).toBe('')
    expect(document.documentElement.scrollTop).toBe(400)
  })

  it('leaves the page only once when the back link is tapped twice', async () => {
    serve()
    const page = await openPage()
    const goBack = vi.spyOn(window.history, 'back')
    const back = within(page).getByRole('link', { name: 'Voltar para o dia' })

    fireEvent.click(back)
    fireEvent.click(back)

    await screen.findByRole('button', { name: 'Adicionar em Jantar' })
    expect(goBack).toHaveBeenCalledTimes(1)
  })

  it('replaces the address with the day when the page was opened by its own link', async () => {
    serve()
    setDesktop(false)
    window.history.replaceState(null, '', '/#hoje/adicionar')
    const length = window.history.length
    render(<TodayPage />)

    fireEvent.click(await screen.findByRole('link', { name: 'Voltar para o dia' }))

    await screen.findByRole('button', { name: 'Adicionar em Jantar' })
    expect(window.location.hash).toBe('#hoje')
    expect(window.history.length).toBe(length)
  })

  it('keeps the search when the quantity sheet is closed', async () => {
    serve()
    const page = await openPage()
    const sheet = await pickRice(page)

    fireEvent.click(within(sheet).getByRole('button', { name: 'Escolher outro alimento' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(within(page).getByRole('searchbox', { name: 'Buscar alimento' })).toHaveValue('arroz')
  })
})

describe('the barcode', () => {
  async function lookUp(code: string) {
    const sheet = await openAddTo('Lanche')
    fireEvent.mouseDown(within(sheet).getByRole('tab', { name: 'Código' }))
    fireEvent.change(await within(sheet).findByLabelText('Código de barras'), { target: { value: code } })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Buscar produto' }))
    return sheet
  }

  it('picks the product it finds', async () => {
    serve()
    const sheet = await lookUp('7891000100103')

    expect(await within(sheet).findByText('Nutella (Ferrero)')).toBeInTheDocument()
    expect(within(sheet).getByLabelText('Quantidade (g)')).toHaveValue(100)
  })

  it('offers the quick add for an unknown product', async () => {
    serve(() => problem(404))
    const sheet = await lookUp('12345678')

    expect(await within(sheet).findByText('Produto não encontrado')).toBeInTheDocument()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Adicionar rápido' }))
    expect(await within(sheet).findByRole('form', { name: 'Adicionar rápido' })).toBeInTheDocument()
  })

  it('explains when the product source is down and tries again', async () => {
    let answer = problem(503)
    serve(() => answer)
    const sheet = await lookUp('12345678')

    expect(await within(sheet).findByText('Answered 503')).toBeInTheDocument()
    answer = jsonResponse(nutella)
    fireEvent.click(within(sheet).getByRole('button', { name: 'Tentar de novo' }))

    expect(await within(sheet).findByText('Nutella (Ferrero)')).toBeInTheDocument()
  })
})

describe('swapping the food of an entry', () => {
  it('sends the new food with its own unit', async () => {
    serve()
    render(<TodayPage />)
    fireEvent.click(await screen.findByRole('button', { name: /^Arroz/ }))
    const sheet = await screen.findByRole('dialog')

    fireEvent.click(within(sheet).getByRole('button', { name: 'Trocar alimento' }))
    fireEvent.change(within(sheet).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'milk' } })
    fireEvent.click(await within(sheet).findByRole('button', { name: /^Milkshake de morango/ }))
    expect(within(sheet).getByText('No lugar de Arroz, tipo 1, cozido')).toBeInTheDocument()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(calls('/api/diary/entries/adjusted-rice', 'PATCH')).toHaveLength(1))
    expect(body('/api/diary/entries/adjusted-rice', 'PATCH')).toEqual({
      foodId: 'milkshake',
      quantity: { amount: 1, unit: 'PORTION' },
    })
  })
})
