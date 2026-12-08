import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '../diary/testSupport.ts'
import { calls, fetchMock } from '../session/testSupport.ts'
import type { Measure, MeasurementUnit } from './foodApi.ts'
import { MeasurePicker } from './MeasurePicker.tsx'

const unit = { id: 'm-unit', name: 'unidade', pluralName: 'unidades', amount: 50, own: false }
const slice = { id: 'm-slice', name: 'fatia', pluralName: 'fatias', amount: 25, own: true }

const onChange = vi.fn<(measure: Measure | null) => void>()

function Picker({ initial = null, foodUnit = 'GRAM' }: { initial?: Measure | null; foodUnit?: MeasurementUnit }) {
  const [value, setValue] = useState<Measure | null>(initial)
  return (
    <MeasurePicker
      foodId="bread"
      foodName="Pão"
      unit={foodUnit}
      value={value}
      onChange={(measure) => {
        onChange(measure)
        setValue(measure)
      }}
    />
  )
}

function serve(measures = [unit, slice]) {
  fetchMock.mockImplementation(async (url, init) => {
    const method = init?.method ?? 'GET'
    if (method === 'POST') return jsonResponse({ id: 'm-new', own: true, ...JSON.parse(String(init?.body)) }, 201)
    if (method === 'DELETE') return new Response(null, { status: 204 })
    return jsonResponse(String(url) === '/api/foods/bread/measures' ? measures : [])
  })
}

function open() {
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Medida de Pão' }), { key: 'Enter' })
}

beforeEach(() => {
  fetchMock.mockReset()
  onChange.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('MeasurePicker', () => {
  it('offers the food unit and the measures of the food', async () => {
    serve()
    render(<Picker />)
    await waitFor(() => expect(calls('/api/foods/bread/measures')).toHaveLength(1))
    open()

    expect(await screen.findByRole('option', { name: 'g' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'unidade (50 g)' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('option', { name: 'fatia (25 g)' }))

    expect(onChange).toHaveBeenCalledWith({ name: 'fatia', pluralName: 'fatias', amount: 25 })
  })

  it('goes back to the food unit', async () => {
    serve()
    render(<Picker initial={{ name: 'fatia', pluralName: 'fatias', amount: 25 }} />)
    await waitFor(() => expect(calls('/api/foods/bread/measures')).toHaveLength(1))
    open()
    fireEvent.click(await screen.findByRole('option', { name: 'g' }))

    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('keeps a measure the food no longer lists', async () => {
    serve([])
    render(<Picker initial={{ name: 'xícara', pluralName: 'xícaras', amount: 120 }} />)
    await waitFor(() => expect(calls('/api/foods/bread/measures')).toHaveLength(1))

    expect(screen.getByRole('combobox', { name: 'Medida de Pão' })).toHaveTextContent('xícara')
    expect(screen.queryByRole('button', { name: /Apagar a medida/ })).not.toBeInTheDocument()
  })

  it('creates a measure and selects it', async () => {
    serve()
    render(<Picker />)
    await waitFor(() => expect(calls('/api/foods/bread/measures')).toHaveLength(1))
    open()
    fireEvent.click(await screen.findByRole('option', { name: 'Nova medida' }))

    const create = screen.getByRole('button', { name: 'Criar medida' })
    expect(create).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: ' colher ' } })
    fireEvent.change(screen.getByLabelText('Plural'), { target: { value: 'colheres' } })
    fireEvent.change(screen.getByLabelText('Quanto vale (g)'), { target: { value: '15' } })
    fireEvent.click(create)

    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ name: 'colher', pluralName: 'colheres', amount: 15 }))
    expect(JSON.parse(String(calls('/api/foods/bread/measures', 'POST')[0][1]?.body))).toEqual({
      name: 'colher',
      pluralName: 'colheres',
      amount: 15,
    })
    expect(screen.queryByRole('region', { name: 'Nova medida de Pão' })).not.toBeInTheDocument()
  })

  it('cancels a new measure without changing the choice', async () => {
    serve()
    render(<Picker />)
    open()
    fireEvent.click(await screen.findByRole('option', { name: 'Nova medida' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('button', { name: 'Criar medida' })).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('deletes only a measure of the user and falls back to the food unit', async () => {
    serve()
    const { rerender } = render(<Picker key="unit" initial={{ name: 'unidade', pluralName: 'unidades', amount: 50 }} />)
    await waitFor(() => expect(calls('/api/foods/bread/measures')).toHaveLength(1))
    expect(screen.queryByRole('button', { name: /Apagar a medida/ })).not.toBeInTheDocument()

    rerender(<Picker key="slice" initial={{ name: 'fatia', pluralName: 'fatias', amount: 25 }} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Apagar a medida fatia' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(null))
    expect(calls('/api/foods/bread/measures/m-slice', 'DELETE')).toHaveLength(1)
  })

  it('shows only the unit for a food counted in portions', () => {
    serve()
    render(<Picker foodUnit="PORTION" />)

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.getByText('porção')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
