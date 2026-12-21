import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, rice } from '../diary/testSupport.ts'
import { calls, fetchMock } from '../session/testSupport.ts'
import type { PlanSummary } from './planApi.ts'
import { PlansPage } from './PlansPage.tsx'
import { bulking, cutting, summary } from './testSupport.ts'

const potato = { ...rice, id: 'potato', name: 'Batata, inglesa, cozida' }
const spoon = { name: 'colher', pluralName: 'colheres', amount: 25 }
const unit = { name: 'unidade', pluralName: 'unidades', amount: 45 }
const egg = { ...rice, id: 'egg', name: 'Ovo cozido', measures: [{ id: 'egg-unit', own: false, ...unit }] }

function serve(plans: PlanSummary[] = [summary(bulking), summary(cutting)]) {
  fetchMock.mockImplementation(async (url, init) => {
    const path = String(url)
    const method = init?.method ?? 'GET'
    if (path === '/api/plans' && method === 'GET') return jsonResponse(plans)
    if (path.endsWith('/measures')) return jsonResponse(path === '/api/foods/rice/measures' ? [{ id: 'm-spoon', own: false, ...spoon }] : [])
    if (path.startsWith('/api/foods?query=')) return jsonResponse(path.includes('batata') ? [potato] : path.includes('ovo') ? [egg] : [rice])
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

function openMeal(form: HTMLElement, name: string) {
  fireEvent.click(within(form).getByRole('button', { name: new RegExp(`^${name}`) }))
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
    type(form, 'Início', '2026-12-07')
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
      startsOn: '2026-12-07',
      endsOn: null,
      targets: { kcal: 2200, protein: 150, carbohydrate: 250, fat: 70 },
      meals: [{ name: 'Almoço', time: '12:30', notes: null, items: [{ foodId: 'rice', quantity: { amount: 180, unit: 'GRAM' }, measure: null, alternatives: [{ foodId: 'potato', quantity: { amount: 400, unit: 'GRAM' }, measure: null }] }] }],
    })
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Plano' })).not.toBeInTheDocument())
  })

  it('loads a plan, removes a meal and replaces the whole plan', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })
    expect(within(form).getByLabelText('Nome do plano')).toHaveValue('Cutting')

    fireEvent.click(within(form).getByRole('button', { name: /^Jantar/ }))
    fireEvent.click(within(form).getByRole('button', { name: 'Remover refeição' }))
    const confirmation = await screen.findByRole('alertdialog', { name: 'Remover Jantar?' })
    fireEvent.click(within(confirmation).getByRole('button', { name: 'Remover' }))
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls('/api/plans/plan-1', 'PUT')).toHaveLength(1))
    expect(body('/api/plans/plan-1', 'PUT').meals.map((meal: { name: string }) => meal.name)).toEqual(['Almoço'])
  })

  it('keeps the substitutions of a loaded plan and removes one', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })
    openMeal(form, 'Almoço')
    const substitutions = within(form).getByRole('list', { name: 'Substituições de Arroz, tipo 1, cozido' })
    expect(within(substitutions).getByLabelText('Quantidade de Batata, inglesa, cozida (g)')).toHaveValue(400)

    fireEvent.click(within(substitutions).getByRole('button', { name: 'Remover Batata, inglesa, cozida' }))
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls('/api/plans/plan-1', 'PUT')).toHaveLength(1))
    expect(body('/api/plans/plan-1', 'PUT').meals[0].items[0].alternatives).toEqual([])
  })

  it('counts a food in its household measure and saves the amount in grams', async () => {
    const measured = { ...cutting, meals: [{ ...cutting.meals[0], items: [{ ...cutting.meals[0].items[0], measure: spoon }] }] }
    serve()
    fetchMock.mockImplementationOnce(async () => jsonResponse([summary(measured)]))
    fetchMock.mockImplementationOnce(async () => jsonResponse(measured))
    render(<PlansPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Editar' }))
    const form = await screen.findByRole('form', { name: 'Plano' })
    expect(within(form).getByLabelText('Quantidade de Arroz, tipo 1, cozido (colheres)')).toHaveValue(6)

    fireEvent.keyDown(within(form).getByRole('combobox', { name: 'Medida de Arroz, tipo 1, cozido' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('option', { name: 'g' }))
    expect(within(form).getByLabelText('Quantidade de Arroz, tipo 1, cozido (g)')).toHaveValue(150)

    fireEvent.keyDown(within(form).getByRole('combobox', { name: 'Medida de Arroz, tipo 1, cozido' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('option', { name: 'colher (25 g)' }))
    type(form, 'Quantidade de Arroz, tipo 1, cozido (colheres)', '0.333')
    expect(within(form).getByLabelText('Quantidade de Arroz, tipo 1, cozido (colheres)')).toHaveValue(0.333)
    type(form, 'Quantidade de Arroz, tipo 1, cozido (colheres)', '4')
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls('/api/plans/plan-1', 'PUT')).toHaveLength(1))
    const item = body('/api/plans/plan-1', 'PUT').meals[0].items[0]
    expect(item.quantity).toEqual({ amount: 100, unit: 'GRAM' })
    expect(item.measure).toEqual(spoon)
  })

  it('adds a food with a unit as one unit and shows its weight', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })
    openMeal(form, 'Almoço')

    fireEvent.click(within(form).getAllByRole('button', { name: 'Adicionar alimento' })[0])
    fireEvent.change(within(form).getByRole('searchbox', { name: 'Buscar alimento' }), { target: { value: 'ovo' } })
    fireEvent.click(await within(form).findByRole('button', { name: /^Ovo cozido/ }))
    expect(within(form).getByLabelText('Quantidade de Ovo cozido (unidades)')).toHaveValue(1)
    expect(within(form).getByText('= 45g')).toBeInTheDocument()
    type(form, 'Quantidade de Ovo cozido (unidades)', '2')
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls('/api/plans/plan-1', 'PUT')).toHaveLength(1))
    expect(body('/api/plans/plan-1', 'PUT').meals[0].items.at(-1)).toMatchObject({ foodId: 'egg', quantity: { amount: 90, unit: 'GRAM' }, measure: unit })
  })

  it('builds the time options only once a time select opens', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })
    openMeal(form, 'Almoço')
    expect(screen.queryByRole('option', { name: '12:30', hidden: true })).not.toBeInTheDocument()

    fireEvent.keyDown(within(form).getAllByRole('combobox', { name: 'Horário' })[0], { key: 'Enter' })

    expect(await screen.findByRole('option', { name: '12:30' })).toBeInTheDocument()
  })

  it('adds up the meals and the day against the targets', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })

    expect(within(form).getByRole('status', { name: 'Soma do dia' })).toHaveTextContent('492 de 2.000 kcal')
    expect(within(form).getByRole('button', { name: /^Almoço/ })).toHaveTextContent('12:30 · 1 alimento · 192 kcal')

    openMeal(form, 'Almoço')
    type(form, 'Quantidade de Arroz, tipo 1, cozido (g)', '300')
    expect(within(form).getByRole('status', { name: 'Soma do dia' })).toHaveTextContent('684 de 2.000 kcal')
  })

  it('says what is missing before the plan can be saved', async () => {
    serve([])
    render(<PlansPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Novo plano' }))
    const form = await screen.findByRole('form', { name: 'Plano' })

    expect(within(form).getByText('Dê um nome ao plano (e mais 3)')).toBeInTheDocument()
  })

  it('reorders and duplicates meals', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })
    expect(within(form).getByRole('button', { name: 'Subir Almoço' })).toBeDisabled()

    fireEvent.click(within(form).getByRole('button', { name: 'Subir Jantar' }))
    openMeal(form, 'Almoço')
    fireEvent.click(within(form).getByRole('button', { name: 'Duplicar' }))
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls('/api/plans/plan-1', 'PUT')).toHaveLength(1))
    expect(body('/api/plans/plan-1', 'PUT').meals.map((meal: { name: string }) => meal.name)).toEqual(['Jantar', 'Almoço', 'Almoço (cópia)'])
  })

  it('saves the notes of a meal', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0])
    const form = await screen.findByRole('form', { name: 'Plano' })

    fireEvent.change(within(form).getAllByLabelText('Observações')[0], { target: { value: ' Comer devagar ' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls('/api/plans/plan-1', 'PUT')).toHaveLength(1))
    expect(body('/api/plans/plan-1', 'PUT').meals[0].notes).toBe('Comer devagar')
  })

  it('duplicates a plan as a new one', async () => {
    serve()
    render(<PlansPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'Duplicar Cutting' }))
    const form = await screen.findByRole('form', { name: 'Plano' })
    expect(within(form).getByLabelText('Nome do plano')).toHaveValue('Cutting (cópia)')
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls('/api/plans', 'POST')).toHaveLength(1))
    expect(body('/api/plans', 'POST').meals).toHaveLength(2)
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

describe('exporting and importing a plan', () => {
  it('downloads a plan as a file named after it', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:plan')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const clicked: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.download)
    })
    serve()
    render(<PlansPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'Exportar Cutting' }))

    await waitFor(() => expect(clicked).toEqual(['Cutting.json']))
    expect(calls('/api/plans/plan-1/export')).toHaveLength(1)
  })

  it('imports a pasted plan as it is, then closes and reloads the list', async () => {
    serve()
    render(<PlansPage />)
    await screen.findByText('Cutting')
    const file = { version: 1, name: 'Do PDF', targets: cutting.targets, meals: [] }

    fireEvent.click(screen.getByRole('button', { name: 'Importar' }))
    const form = await screen.findByRole('form', { name: 'Importar plano' })
    type(form, 'Ou cole o texto do plano', JSON.stringify(file))
    fireEvent.click(within(form).getByRole('button', { name: 'Importar' }))

    await waitFor(() => expect(calls('/api/plans/import', 'POST')).toHaveLength(1))
    expect(body('/api/plans/import', 'POST')).toEqual(file)
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Importar plano' })).not.toBeInTheDocument())
    expect(calls('/api/plans')).toHaveLength(2)
  })

  it('reads the chosen file into the text', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Importar' }))
    const form = await screen.findByRole('form', { name: 'Importar plano' })
    const chosen = new File(['{"version": 1}'], 'plano.json', { type: 'application/json' })

    fireEvent.change(within(form).getByLabelText('Arquivo do plano'), { target: { files: [chosen] } })

    await waitFor(() => expect(within(form).getByLabelText('Ou cole o texto do plano')).toHaveValue('{"version": 1}'))
  })

  it('shows why the chosen file could not be read', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Importar' }))
    const form = await screen.findByRole('form', { name: 'Importar plano' })
    const unreadable = new File([''], 'plano.json', { type: 'application/json' })
    Object.defineProperty(unreadable, 'text', { value: () => Promise.reject(new Error('Arquivo ilegível')) })

    fireEvent.change(within(form).getByLabelText('Arquivo do plano'), { target: { files: [unreadable] } })

    expect(await within(form).findByText('Arquivo ilegível')).toBeInTheDocument()
  })

  it('explains a text that is not JSON without calling the server', async () => {
    serve()
    render(<PlansPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Importar' }))
    const form = await screen.findByRole('form', { name: 'Importar plano' })
    expect(within(form).getByRole('button', { name: 'Importar' })).toBeDisabled()

    type(form, 'Ou cole o texto do plano', 'Almoço: arroz 320 g')
    fireEvent.click(within(form).getByRole('button', { name: 'Importar' }))

    expect(await within(form).findByText(/não é um arquivo de plano válido/)).toBeInTheDocument()
    expect(calls('/api/plans/import', 'POST')).toHaveLength(0)
  })

  it('shows why the server refused the file and keeps the text', async () => {
    serve()
    fetchMock.mockImplementationOnce(async () => jsonResponse([summary(cutting)]))
    render(<PlansPage />)
    await screen.findByText('Cutting')
    fetchMock.mockImplementationOnce(async () =>
      jsonResponse({ title: 'Invalid input', detail: 'There is no TACO food with the number 9999' }, 400),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Importar' }))
    const form = await screen.findByRole('form', { name: 'Importar plano' })
    type(form, 'Ou cole o texto do plano', '{"version": 1}')

    fireEvent.click(within(form).getByRole('button', { name: 'Importar' }))

    expect(await within(form).findByText('There is no TACO food with the number 9999')).toBeInTheDocument()
    expect(within(form).getByLabelText('Ou cole o texto do plano')).toHaveValue('{"version": 1}')
  })
})
