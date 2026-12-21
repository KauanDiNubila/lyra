import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WeightCalendar } from './WeightCalendar.tsx'

const weights = [
  { date: '2026-10-28', kilograms: 85 },
  { date: '2026-11-03', kilograms: 84 },
  { date: '2026-11-23', kilograms: 82.45 },
  { date: '2026-11-25', kilograms: 82.1 },
]

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 25, 9, 0))
})

afterEach(() => {
  vi.useRealTimers()
})

function days() {
  return within(screen.getByRole('table', { name: 'Últimos 7 dias' })).getAllByRole('cell')
}

describe('WeightCalendar', () => {
  it('shows the latest weight with the last seven days ending today', () => {
    render(<WeightCalendar weights={weights} />)

    expect(screen.getByText('82,1 kg')).toBeInTheDocument()
    expect(screen.getByText('-0,35 kg nos últimos 7 dias')).toBeInTheDocument()
    expect(days()).toHaveLength(7)
    expect(days()[0]).toHaveTextContent('19·')
    expect(days()[6]).toHaveTextContent('2582,1')
    expect(days()[6]).toHaveAttribute('aria-current', 'date')
    expect(screen.queryByRole('table', { name: 'Calendário do mês' })).not.toBeInTheDocument()
  })

  it('opens the month up to the current week and closes it again', () => {
    render(<WeightCalendar weights={weights} />)

    fireEvent.click(screen.getByRole('button', { name: 'Ver o mês' }))
    const month = screen.getByRole('table', { name: 'Calendário do mês' })
    expect(within(month).getAllByRole('row')).toHaveLength(6)
    expect(screen.getByText('-2,9 kg em novembro')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Últimos 7 dias' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Ver só os últimos 7 dias' }))
    expect(days()).toHaveLength(7)
  })

  it('adds up the weeks of the month to the change of the month', () => {
    render(<WeightCalendar weights={[{ date: '2026-10-31', kilograms: 83 }, { date: '2026-11-01', kilograms: 85 }, ...weights.slice(1)]} />)

    fireEvent.click(screen.getByRole('button', { name: 'Ver o mês' }))

    const month = screen.getByRole('table', { name: 'Calendário do mês' })
    const changes = within(month).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell')[7].textContent)
    const total = changes.reduce((sum, text) => sum + Number((text || '0').replace(',', '.')), 0)
    expect(screen.getByText('-0,9 kg em novembro')).toBeInTheDocument()
    expect(total).toBeCloseTo(-0.9)
  })

  it('keeps the shown month while closing and goes back to the current one on reopening', () => {
    render(<WeightCalendar weights={weights} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ver o mês' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))

    fireEvent.click(screen.getByRole('button', { name: 'Ver só os últimos 7 dias' }))
    expect(screen.getByRole('heading', { hidden: true })).toHaveTextContent('Outubro de 2026')

    fireEvent.click(screen.getByRole('button', { name: 'Ver o mês' }))
    expect(screen.getByRole('heading')).toHaveTextContent('Novembro de 2026')
  })

  it('leaves out the weeks that have not started yet', () => {
    vi.setSystemTime(new Date(2026, 10, 10, 9, 0))
    render(<WeightCalendar weights={weights.slice(0, 2)} />)

    fireEvent.click(screen.getByRole('button', { name: 'Ver o mês' }))

    expect(within(screen.getByRole('table', { name: 'Calendário do mês' })).getAllByRole('row')).toHaveLength(4)
  })

  it('walks back through the months, never past the current one', () => {
    render(<WeightCalendar weights={weights} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ver o mês' }))
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))

    expect(screen.getByRole('heading', { name: 'Outubro de 2026' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeEnabled()
  })
})
