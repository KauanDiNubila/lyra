import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TrendPoint } from './weightTrend.ts'
import { formatShortDate, roundToTenth } from './weightRules.ts'
import { WeightTrend } from './WeightTrend.tsx'

vi.mock('./WeightChart.tsx', () => ({
  default: ({ points }: { points: TrendPoint[] }) => <p>{points.length} pontos no gráfico</p>,
}))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 30, 12))
})

afterEach(() => vi.useRealTimers())

const weights = [
  { date: '2026-08-15', kilograms: 88 },
  { date: '2026-11-20', kilograms: 84 },
  { date: '2026-11-26', kilograms: 83 },
  { date: '2026-11-30', kilograms: 82 },
]

describe('the weight trend', () => {
  it('shows the latest seven day average and the last thirty days', async () => {
    render(<WeightTrend weights={weights} />)

    expect(screen.getByText('82,5 kg')).toBeInTheDocument()
    expect(await screen.findByText('3 pontos no gráfico')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '30 dias' })).toBeChecked()
  })

  it('shows the whole history when asked', async () => {
    render(<WeightTrend weights={weights} />)

    fireEvent.click(screen.getByRole('radio', { name: 'Tudo' }))

    expect(await screen.findByText('4 pontos no gráfico')).toBeInTheDocument()
  })

  it('asks for a second weight before drawing the trend', () => {
    render(<WeightTrend weights={weights.slice(0, 1)} />)

    expect(screen.getByText('Registre pelo menos dois pesos para ver a tendência.')).toBeInTheDocument()
  })

  it('points to a longer period when the recent days have no trend', () => {
    render(<WeightTrend weights={[weights[0], { date: '2026-09-01', kilograms: 87 }]} />)

    expect(screen.getByText('Menos de dois pesos nos últimos 30 dias. Escolha um período maior para ver a tendência.')).toBeInTheDocument()
  })
})

describe('formatShortDate', () => {
  it('shows the day and the short month', () => {
    expect(formatShortDate('2026-11-03')).toBe('3 nov')
  })
})

describe('roundToTenth', () => {
  it('rounds to one decimal only for display', () => {
    expect(roundToTenth(82.4666)).toBe(82.5)
    expect(roundToTenth(82.44)).toBe(82.4)
  })
})
