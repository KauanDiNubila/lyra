import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPendingWrites, pendingWrites } from '../offline/pendingWrites.ts'
import type { Weight } from './weightApi.ts'
import { WeightPage } from './WeightPage.tsx'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' },
  })
}

const fetchMock = vi.fn<typeof fetch>()

function callsWith(method: string) {
  return fetchMock.mock.calls.filter(([, init]) => init?.method === method)
}

function typeWeight(value: string) {
  const field = screen.getByLabelText(/^Peso/)
  fireEvent.change(field, { target: { value } })
  fireEvent.blur(field)
}

function saveButton() {
  return screen.getByRole('button', { name: 'Salvar peso' })
}

function updateButton() {
  return screen.getByRole('button', { name: 'Atualizar peso' })
}

function serveWeights(weights: Weight[]) {
  fetchMock.mockImplementation(async (url, init) => {
    if (init?.method === 'PUT') {
      const kilograms = JSON.parse(String(init.body)).kilograms
      const date = String(url).split('/').pop() ?? ''
      weights = [...weights.filter((weight) => weight.date !== date), { date, kilograms }]
        .sort((a, b) => a.date.localeCompare(b.date))
      return jsonResponse({ date, kilograms })
    }
    if (init?.method === 'DELETE') {
      const date = String(url).split('/').pop()
      weights = weights.filter((weight) => weight.date !== date)
      return new Response(null, { status: 204 })
    }
    return jsonResponse(weights)
  })
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 25, 9, 0))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function openHistory() {
  fireEvent.click(await screen.findByRole('button', { name: /^Histórico/ }))
}

describe('WeightPage', () => {
  it('invites to record the first weight when there is none', async () => {
    serveWeights([])
    render(<WeightPage />)

    expect(await screen.findByText('Nenhum peso registrado')).toBeInTheDocument()
  })

  it('keeps the history closed until it is asked for', async () => {
    serveWeights([{ date: '2026-11-25', kilograms: 81.9 }])
    render(<WeightPage />)

    const trigger = await screen.findByRole('button', { name: /^Histórico.*1 registro$/ })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
  })

  it('shows the history a week at a time', async () => {
    serveWeights(Array.from({ length: 9 }, (_, day) => ({ date: `2026-11-1${day}`, kilograms: 80 + day })))
    render(<WeightPage />)
    await openHistory()

    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(7)
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais' }))
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(9)
    expect(screen.queryByRole('button', { name: 'Ver mais' })).not.toBeInTheDocument()
  })

  it('lists the weights from the newest, with the change since the previous one', async () => {
    serveWeights([
      { date: '2026-11-23', kilograms: 82.45 },
      { date: '2026-11-24', kilograms: 82.1 },
      { date: '2026-11-25', kilograms: 82.1 },
    ])
    render(<WeightPage />)

    await openHistory()
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('82,1 kg'),
      expect.stringContaining('82,1 kg'),
      expect.stringContaining('82,45 kg'),
    ])
    expect(items[0]).toHaveTextContent('qua., 25 de nov. de 2026')
    expect(items[0]).not.toHaveTextContent('-0')
    expect(items[1]).toHaveTextContent('-0,35 kg')
    expect(items[2]).not.toHaveTextContent(' · ')
  })

  it('records the weight of today and shows it in the history', async () => {
    serveWeights([])
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')

    typeWeight('82.4')
    fireEvent.click(saveButton())

    await openHistory()
    expect(await within(await screen.findByRole('list')).findByText('82,4 kg')).toBeInTheDocument()
    expect(callsWith('PUT')[0]?.[0]).toBe('/api/weights/2026-11-25')
    expect(JSON.parse(String(callsWith('PUT')[0]?.[1]?.body))).toEqual({ kilograms: 82.4 })
    expect(screen.getByLabelText(/^Peso/)).toHaveDisplayValue('82.40')
  })

  it('keeps a weight saved without internet in the history', async () => {
    serveWeights([])
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')
    const serveList = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => {
      if (init?.method === 'PUT') throw new TypeError('Failed to fetch')
      return serveList(url, init)
    })

    typeWeight('82.4')
    fireEvent.click(saveButton())

    await openHistory()
    expect(await within(await screen.findByRole('list')).findByText('82,4 kg')).toBeInTheDocument()
    expect(screen.queryByText('Não foi possível salvar o peso')).not.toBeInTheDocument()
    expect(screen.getByText('Salvo só neste aparelho. Ainda não foi enviado.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Peso salvo' })).not.toBeInTheDocument()
  })

  it('starts from the last weight and steps it by 0.05 kg', async () => {
    serveWeights([{ date: '2026-11-24', kilograms: 82.1 }])
    render(<WeightPage />)
    await openHistory()
    await within(await screen.findByRole('list')).findByText('82,1 kg')
    const field = screen.getByLabelText(/^Peso/)
    expect(field).toHaveDisplayValue('82.10')

    fireEvent.click(screen.getByRole('button', { name: 'Mais 0,05 kg' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mais 0,05 kg' }))
    expect(field).toHaveDisplayValue('82.20')
    fireEvent.click(screen.getByRole('button', { name: 'Menos 0,05 kg' }))
    fireEvent.click(saveButton())

    await waitFor(() => expect(callsWith('PUT')).toHaveLength(1))
    expect(JSON.parse(String(callsWith('PUT')[0]?.[1]?.body))).toEqual({ kilograms: 82.15 })
  })

  it('starts the first weight from 70 kg', async () => {
    serveWeights([])
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')

    fireEvent.click(screen.getByRole('button', { name: 'Mais 0,05 kg' }))

    expect(screen.getByLabelText(/^Peso/)).toHaveDisplayValue('70.05')
  })

  it('picks another day in the calendar and shows the weight that day already has', async () => {
    serveWeights([{ date: '2026-11-24', kilograms: 82.1 }])
    render(<WeightPage />)
    await openHistory()
    await within(await screen.findByRole('list')).findByText('82,1 kg')

    fireEvent.click(screen.getByRole('button', { name: /^Hoje, 25 nov/ }))
    const sheet = await screen.findByRole('dialog', { name: 'Calendário' })
    fireEvent.click(within(sheet).getByRole('button', { name: 'terça-feira, 24 de novembro, peso registrado' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Calendário' })).not.toBeInTheDocument())
    expect(updateButton()).toBeDisabled()
    typeWeight('82.3')
    fireEvent.click(updateButton())
    await waitFor(() => expect(callsWith('PUT')[0]?.[0]).toBe('/api/weights/2026-11-24'))
  })

  it('says which weight will be replaced only after the value changes', async () => {
    serveWeights([{ date: '2026-11-25', kilograms: 82.1 }])
    render(<WeightPage />)

    expect(await screen.findByRole('button', { name: 'Atualizar peso' })).toBeDisabled()
    expect(screen.queryByText(/Vai trocar/)).not.toBeInTheDocument()

    typeWeight('82.35')

    expect(screen.getByText('Vai trocar 82,1 kg por 82,35 kg.')).toBeInTheDocument()
    expect(updateButton()).toBeEnabled()
  })

  it('does not talk about replacing on a day without weight', async () => {
    serveWeights([{ date: '2026-11-24', kilograms: 82.1 }])
    render(<WeightPage />)
    await openHistory()

    typeWeight('82.35')

    expect(screen.queryByText(/Vai trocar/)).not.toBeInTheDocument()
    expect(saveButton()).toBeEnabled()
  })

  it('confirms the saved weight and then offers to update it', async () => {
    serveWeights([])
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')

    typeWeight('82.4')
    fireEvent.click(saveButton())

    expect(await screen.findByRole('button', { name: 'Peso salvo' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Peso salvo')
    expect(screen.queryByText(/Vai trocar/)).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Atualizar peso' })).toBeDisabled()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('lets the user correct the weight while it is still confirming', async () => {
    serveWeights([])
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')
    typeWeight('82.4')
    fireEvent.click(saveButton())
    await screen.findByRole('button', { name: 'Peso salvo' })

    fireEvent.click(screen.getByRole('button', { name: 'Mais 0,05 kg' }))

    expect(screen.getByText('Vai trocar 82,4 kg por 82,45 kg.')).toBeInTheDocument()
    fireEvent.click(updateButton())
    await waitFor(() => expect(callsWith('PUT')).toHaveLength(2))
    expect(await screen.findByRole('button', { name: 'Peso salvo' })).toBeInTheDocument()
  })

  it('keeps what the user types while the weight is being saved', async () => {
    let answerPut: (response: Response) => void = () => {}
    let weights: Weight[] = []
    fetchMock.mockImplementation(async (_url, init) =>
      init?.method === 'PUT' ? new Promise<Response>((resolve) => { answerPut = resolve }) : jsonResponse(weights))
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')
    typeWeight('82.4')
    fireEvent.click(saveButton())
    await waitFor(() => expect(callsWith('PUT')).toHaveLength(1))

    typeWeight('83')
    weights = [{ date: '2026-11-25', kilograms: 82.4 }]
    await act(async () => answerPut(jsonResponse(weights[0])))

    expect(screen.getByText('Vai trocar 82,4 kg por 83 kg.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Peso/)).toHaveDisplayValue('83')
    expect(updateButton()).toBeEnabled()
  })

  it('lets the user send again a weight the server could not save', async () => {
    let isServerDown = true
    let weights: Weight[] = []
    fetchMock.mockImplementation(async (_url, init) => {
      if (init?.method !== 'PUT') return jsonResponse(weights)
      if (isServerDown) return jsonResponse({}, 500)
      weights = [{ date: '2026-11-25', kilograms: 82.4 }]
      return jsonResponse(weights[0])
    })
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')
    typeWeight('82.4')
    fireEvent.click(saveButton())

    const retry = await screen.findByRole('button', { name: 'Tentar enviar' })
    expect(retry).toBeEnabled()
    expect(screen.getByRole('status')).toHaveTextContent('Peso guardado só neste aparelho')
    isServerDown = false
    fireEvent.click(retry)

    expect(await screen.findByRole('button', { name: 'Peso salvo' })).toBeInTheDocument()
    expect(screen.queryByText(/Salvo só neste aparelho/)).not.toBeInTheDocument()
    expect(pendingWrites()).toEqual([])
  })

  it('keeps a queued weight ready to send when it cannot be deleted', async () => {
    fetchMock.mockImplementation(async (_url, init) => {
      if (init?.method) throw new TypeError('Failed to fetch')
      return jsonResponse([])
    })
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')
    typeWeight('82.4')
    fireEvent.click(saveButton())
    await screen.findByRole('button', { name: 'Tentar enviar' })

    await openHistory()
    fireEvent.click(screen.getByRole('button', { name: 'Apagar o peso de qua., 25 de nov. de 2026' }))

    expect(await screen.findByText('Não foi possível apagar o peso')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar enviar' })).toBeEnabled()
    expect(pendingWrites()).toHaveLength(1)
  })

  it('deletes a queued weight the server never received', async () => {
    fetchMock.mockImplementation(async (_url, init) => {
      if (init?.method === 'PUT') throw new TypeError('Failed to fetch')
      return init?.method === 'DELETE' ? jsonResponse({ detail: 'Weight not found' }, 404) : jsonResponse([])
    })
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')
    typeWeight('82.4')
    fireEvent.click(saveButton())
    await screen.findByRole('button', { name: 'Tentar enviar' })

    await openHistory()
    fireEvent.click(screen.getByRole('button', { name: 'Apagar o peso de qua., 25 de nov. de 2026' }))

    expect(await screen.findByText('Nenhum peso registrado')).toBeInTheDocument()
    expect(screen.queryByText('Não foi possível apagar o peso')).not.toBeInTheDocument()
    expect(pendingWrites()).toEqual([])
  })

  it('confirms a saved weight even when the list cannot be loaded', async () => {
    fetchMock.mockImplementation(async (_url, init) =>
      init?.method === 'PUT' ? jsonResponse({ date: '2026-11-25', kilograms: 82.4 }) : jsonResponse({}, 500))
    render(<WeightPage />)
    await screen.findByText('Não foi possível carregar os pesos')
    typeWeight('82.4')
    fireEvent.click(saveButton())

    expect(await screen.findByRole('button', { name: 'Peso salvo' })).toBeInTheDocument()
    expect(screen.getByLabelText(/^Peso/)).toHaveDisplayValue('82.4')
  })

  it('lets the user send again a queued weight when the list cannot be loaded', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({}, 500))
    render(<WeightPage />)
    await screen.findByText('Não foi possível carregar os pesos')
    typeWeight('82.4')
    fireEvent.click(saveButton())

    expect(await screen.findByRole('button', { name: 'Tentar enviar' })).toBeEnabled()
    expect(screen.getByLabelText(/^Peso/)).toHaveDisplayValue('82.4')
  })

  it('stops showing a queued weight the server refuses later', async () => {
    let answerPut = async (): Promise<Response> => { throw new TypeError('Failed to fetch') }
    fetchMock.mockImplementation(async (_url, init) => (init?.method === 'PUT' ? answerPut() : jsonResponse([])))
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')
    typeWeight('82.4')
    fireEvent.click(saveButton())
    await screen.findByRole('button', { name: 'Tentar enviar' })

    answerPut = async () => jsonResponse({ detail: 'refused' }, 400)
    await act(async () => flushPendingWrites())

    expect(await screen.findByText('Nenhum peso registrado')).toBeInTheDocument()
    expect(saveButton()).toBeInTheDocument()
    expect(screen.queryByText(/Salvo só neste aparelho/)).not.toBeInTheDocument()
  })

  it('shows the saved value everywhere while the list is still reloading', async () => {
    fetchMock.mockImplementation(async (_url, init) => {
      if (init?.method === 'PUT') return jsonResponse({ date: '2026-11-25', kilograms: 82.4 })
      if (callsWith('PUT').length > 0) return new Promise<Response>(() => {})
      return jsonResponse([{ date: '2026-11-25', kilograms: 82.1 }])
    })
    render(<WeightPage />)
    await screen.findByRole('button', { name: 'Atualizar peso' })
    typeWeight('82.4')
    fireEvent.click(updateButton())

    await screen.findByRole('button', { name: 'Peso salvo' })
    expect(screen.getByLabelText(/^Peso/)).toHaveDisplayValue('82.40')
    await openHistory()
    expect(within(screen.getByRole('list')).getByText('82,4 kg')).toBeInTheDocument()
    expect(screen.queryByText('82,1 kg')).not.toBeInTheDocument()
  })

  it('offers to save again after the saved weight is deleted', async () => {
    serveWeights([{ date: '2026-11-24', kilograms: 82.1 }])
    render(<WeightPage />)
    await openHistory()
    typeWeight('82.4')
    fireEvent.click(saveButton())

    fireEvent.click(await screen.findByRole('button', { name: 'Apagar o peso de qua., 25 de nov. de 2026' }))

    await waitFor(() => expect(saveButton()).toBeEnabled())
  })

  it.each([
    ['too low', '19.9', 'O peso precisa estar entre 20 e 500 kg.'],
    ['too high', '8240', 'O peso precisa estar entre 20 e 500 kg.'],
    ['with three decimals', '82.455', 'Use no máximo duas casas decimais.'],
  ])('explains a weight %s and does not send it', async (_case, value, message) => {
    serveWeights([])
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')

    typeWeight(value)

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(saveButton()).toBeDisabled()
    fireEvent.submit(screen.getByRole('form', { name: 'Registrar peso' }))
    expect(callsWith('PUT')).toHaveLength(0)
  })

  it('keeps the value and shows the problem when the server refuses the weight', async () => {
    fetchMock.mockImplementation(async (_url, init) =>
      init?.method === 'PUT'
        ? jsonResponse({ detail: 'Weight must be between 20 and 500 kilograms' }, 400)
        : jsonResponse([]))
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')

    typeWeight('82.4')
    fireEvent.click(saveButton())

    expect(await screen.findByText('Não foi possível salvar o peso')).toBeInTheDocument()
    expect(screen.getByText('Weight must be between 20 and 500 kilograms')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Peso/)).toHaveDisplayValue(/82/)
  })

  it('sends the weight once when the user saves twice', async () => {
    let answerPut: (response: Response) => void = () => {}
    fetchMock.mockImplementation((_url, init) =>
      init?.method === 'PUT'
        ? new Promise((resolve) => { answerPut = resolve })
        : Promise.resolve(jsonResponse([])))
    render(<WeightPage />)
    await screen.findByText('Nenhum peso registrado')
    typeWeight('82.4')

    fireEvent.click(saveButton())
    fireEvent.click(saveButton())
    fireEvent.submit(screen.getByRole('form', { name: 'Registrar peso' }))

    await waitFor(() => expect(callsWith('PUT')).toHaveLength(1))
    await act(async () => answerPut(jsonResponse({ date: '2026-11-25', kilograms: 82.4 })))
    expect(callsWith('PUT')).toHaveLength(1)
  })

  it('deletes a weight and removes it from the history', async () => {
    serveWeights([
      { date: '2026-11-24', kilograms: 82.1 },
      { date: '2026-11-25', kilograms: 81.9 },
    ])
    render(<WeightPage />)
    await openHistory()
    const items = within(screen.getByRole('list')).getAllByRole('listitem')

    fireEvent.click(within(items[0]).getByRole('button', { name: 'Apagar o peso de qua., 25 de nov. de 2026' }))

    await waitFor(() => expect(within(screen.getByRole('list')).queryByText('81,9 kg')).not.toBeInTheDocument())
    expect(callsWith('DELETE')[0]?.[0]).toBe('/api/weights/2026-11-25')
    expect(within(screen.getByRole('list')).getByText('82,1 kg')).toBeInTheDocument()
  })

  it('shows the problem when a weight cannot be deleted', async () => {
    fetchMock.mockImplementation(async (_url, init) =>
      init?.method === 'DELETE'
        ? jsonResponse({ detail: 'Weight not found for 2026-11-25' }, 404)
        : jsonResponse([{ date: '2026-11-25', kilograms: 81.9 }]))
    render(<WeightPage />)
    await openHistory()
    const item = within(screen.getByRole('list')).getByRole('listitem')

    fireEvent.click(within(item).getByRole('button', { name: 'Apagar o peso de qua., 25 de nov. de 2026' }))

    expect(await screen.findByText('Não foi possível apagar o peso')).toBeInTheDocument()
    expect(screen.getByText('Weight not found for 2026-11-25')).toBeInTheDocument()
  })

  it('offers to try again when the history cannot be loaded', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse([{ date: '2026-11-25', kilograms: 81.9 }]))
    render(<WeightPage />)

    expect(await screen.findByText('Não foi possível carregar os pesos')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    await openHistory()
    expect(await within(await screen.findByRole('list')).findByText('81,9 kg')).toBeInTheDocument()
  })
})
