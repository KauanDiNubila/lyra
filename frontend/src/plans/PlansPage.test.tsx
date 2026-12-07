import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, rice } from '../diary/testSupport.ts'
import { calls, fetchMock } from '../session/testSupport.ts'
import type { PlanSummary } from './planApi.ts'
import { PlansPage } from './PlansPage.tsx'
import { bulking, cutting, summary } from './testSupport.ts'

const potato = { ...rice, id: 'potato', name: 'Batata, inglesa, cozida' }

function serve(plans: PlanSummary[] = [summary(bulking), summary(cutting)]) {
  fetchMock.mockImplementation(async (url, init) => {
    const path = String(url)
    const method = init?.method ?? 'GET'
    if (path === '/api/plans' && method === 'GET') return jsonResponse(plans)
    if (path.startsWith('/api/foods?query=')) return jsonResponse(path.includes('batata') ? [potato] : [rice])
    if (method === 'DELETE') return new Response(null, { status: 204 })
    if (path === '/api/plans/plan-1') return jsonResponse(cutting)
    return jsonResponse(cutting, method === 'POST' ? 201 : 200)
  })
}

function body(path: string, method: string) {
  return JSON.parse(String(calls(path, method)[0][1]?.body))
}

function type(container: HTMLElement, label: string, value: string) {
  fireEvent.change(within(container).getByLabelText(label), { target: { value } })
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the list of plans', () => {
  it('shows the active plan first and marks it', async () => {
    serve()
    render(<PlansPage />)

    const titles = await screen.findAllByRole('heading', { level: 2 })
    expect(titles.map((title) => title.textContent)).toEqual(['Cutting', 'Bulking'])
    expect(screen.getAllByText('Ativo')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Ativar' })).toHaveLength(1)
  })

  it('activates a plan and reloads the list', async () => {
    serve()
    render(<PlansPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'Ativar' }))

    await waitFor(() => expect(calls('/api/plans/plan-2/activation', 'POST')).toHaveLength(1))
    await waitFor(() => expect(calls('/api/plans')).toHaveLength(2))
  })

  it('warns that deleting the active plan clears the targets, and deletes it only after the confirmation', async () => {
    serve()
    render(<PlansPage />)
    await screen.findByText('Cutting')

    fireEvent.click(screen.getAllByRole('button', { name: 'Excluir' })[0])
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/Este é o plano ativo/)).toBeInTheDocument()
    expect(calls('/api/plans/plan-1', 'DELETE')).toHaveLength(0)

    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(calls('/api/plans/plan-1', 'DELETE')).toHaveLength(1))
  })

  it('invites to create the first plan', async () => {
    serve([])
    render(<PlansPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'Criar meu plano' }))

    expect(await screen.findByRole('heading', { name: 'Novo plano' })).toBeInTheDocument()
  })
})

describe('the plan editor', () => {
  it('creates a plan with its targets, meal and food', async () => {
    serve([])
    render(<PlansPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Novo plano' }))
    const form = await screen.findByRole('form', { name: 'Plano' })
    const save = within(form).getByRole('button', { name: 'Salvar plano' })
    expect(save).toBeDisabled()

    type(form, 'Nome do plano', 'Manutenção')
    type(form, 'Calorias (kcal)', '2200')
    type(form, 'Proteína (g)', '150')
    type(form, 'Carboidrato (g)', '250')
    type(form, 'Gordura (g)', '70')
    type(form, 'Refeição 1', 'Almoço')
    fireEvent.keyDown(within(form).getByRole('combobox', { name: 'Horário' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('option', { name: '12:30' }))
    fireEvent.click(within(form).getByRole('button', { name: 'Adicionar alimento' }))
    fireEvent.change(within(form).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'arroz' } })
    fireEvent.click(await within(form).findByRole('button', { name: /^Arroz, tipo 1, cozido/ }))
    type(form, 'Quantidade de Arroz, tipo 1, cozido (g)', '180')
    fireEvent.click(within(form).getByRole('button', { name: 'Adicionar substituição de Arroz, tipo 1, cozido' }))
    fireEvent.change(within(form).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'batata' } })
    fireEvent.click(await within(form).findByRole('button', { name: /^Batata, inglesa, cozida/ }))
    type(form, 'Quantidade de Batata, inglesa, cozida (g)', '400')
    expect(within(form).getByRole('list', { name: 'Substituições de Arroz, tipo 1, cozido' })).toHaveTextContent('Batata')
    fireEvent.click(save)

    await waitFor(() => expect(calls('/api/plans', 'POST')).toHaveLength(1))
    expect(body('/api/plans', 'POST')).toEqual({
      name: 'Manutenção',
      targets: { kcal: 2200, protein: 150, carbohydrate: 250, fat: 70 },
      meals: [{ name: 'Almoço', time: '12:30', items: [{ foodId: 'rice', quantity: { amount: 180, unit: 'GRAM' }, alternatives: [{ foodId: 'potato', quantity: { amount: 400, unit: 'GRAM' } }] }] }],
    })
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Plano' })).not.toBeInTheDocument())
  })

  it('loads a plan, removes a meal and replaces the whole plan', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })
    expect(within(form).getByLabelText('Nome do plano')).toHaveValue('Cutting')

    fireEvent.click(within(form).getAllByRole('button', { name: 'Remover refeição' })[1])
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls('/api/plans/plan-1', 'PUT')).toHaveLength(1))
    expect(body('/api/plans/plan-1', 'PUT').meals.map((meal: { name: string }) => meal.name)).toEqual(['Almoço'])
  })

  it('keeps the substitutions of a loaded plan and removes one', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })
    const substitutions = within(form).getByRole('list', { name: 'Substituições de Arroz, tipo 1, cozido' })
    expect(within(substitutions).getByLabelText('Quantidade de Batata, inglesa, cozida (g)')).toHaveValue(400)

    fireEvent.click(within(substitutions).getByRole('button', { name: 'Remover Batata, inglesa, cozida' }))
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls('/api/plans/plan-1', 'PUT')).toHaveLength(1))
    expect(body('/api/plans/plan-1', 'PUT').meals[0].items[0].alternatives).toEqual([])
  })

  it('builds the time options only once a time select opens', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })
    expect(screen.queryAllByRole('option', { hidden: true })).toHaveLength(0)

    fireEvent.keyDown(within(form).getAllByRole('combobox', { name: 'Horário' })[0], { key: 'Enter' })

    expect(await screen.findByRole('option', { name: '12:30' })).toBeInTheDocument()
  })

  it('closes at once when nothing changed', async () => {
    serve([])
    render(<PlansPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Criar meu plano' }))
    await screen.findByRole('form', { name: 'Plano' })

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('form', { name: 'Plano' })).not.toBeInTheDocument())
    expect(screen.queryByText('Descartar as alterações?')).not.toBeInTheDocument()
  })

  it('asks before discarding changes, on Cancelar and on Escape', async () => {
    serve([])
    render(<PlansPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Criar meu plano' }))
    const form = await screen.findByRole('form', { name: 'Plano' })
    type(form, 'Nome do plano', 'Rascunho')

    fireEvent.keyDown(document.body, { key: 'Escape' })
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Continuar editando' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(within(form).getByLabelText('Nome do plano')).toHaveValue('Rascunho')

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Descartar' }))

    await waitFor(() => expect(screen.queryByRole('form', { name: 'Plano' })).not.toBeInTheDocument())
    expect(calls('/api/plans', 'POST')).toHaveLength(0)
  })
})
