import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DiarySummary } from '../diary/diaryApi.ts'
import { jsonResponse, macros, zeroMacros } from '../diary/testSupport.ts'
import { calls, fetchMock } from '../session/testSupport.ts'
import { SummaryPage } from './SummaryPage.tsx'

const WEEK = '/api/diary/summary?from=2026-12-07&to=2026-12-13'

const summary: DiarySummary = {
  from: '2026-12-07',
  to: '2026-12-13',
  loggedDays: 2,
  plannedDays: 2,
  eatenTotal: macros(4000),
  plannedTotal: macros(3800),
  eatenAverage: macros(2000),
  plannedAverage: macros(1900),
  days: [
    { date: '2026-12-07', status: 'COMPLETE', eaten: macros(2100), planned: macros(1900) },
    { date: '2026-12-08', status: 'PARTIAL', eaten: macros(1900), planned: macros(1900) },
  ],
}

const empty: DiarySummary = {
  ...summary,
  loggedDays: 0,
  plannedDays: 0,
  eatenTotal: zeroMacros,
  plannedTotal: zeroMacros,
  eatenAverage: zeroMacros,
  plannedAverage: zeroMacros,
  days: [],
}

function serve(answer: (path: string) => Response = (path) => jsonResponse(path === WEEK ? summary : empty)) {
  fetchMock.mockImplementation(async (url) => answer(String(url)))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 10, 12))
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('summary page', () => {
  it('opens on the current week with the average, the total and each day', async () => {
    serve()
    render(<SummaryPage />)

    expect(await screen.findByText('2 de 7 dias registrados')).toBeInTheDocument()
    expect(screen.getByText('7 a 13 de dez.')).toBeInTheDocument()
    expect(screen.getByText('2.000 kcal')).toBeInTheDocument()
    expect(screen.getByText('plano 1.900 kcal')).toBeInTheDocument()
    expect(screen.getByText('4.000 kcal')).toBeInTheDocument()
    const chart = screen.getByRole('list', { name: 'Calorias por dia' })
    expect(within(chart).getAllByRole('listitem')).toHaveLength(7)
    expect(within(chart).getByText('segunda-feira, 7 de dezembro, 2.100 kcal, plano 1.900 kcal')).toBeInTheDocument()
    expect(within(chart).getByText('quarta-feira, 9 de dezembro, sem registro')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Próximo período' })).toBeDisabled()
  })

  it('shows the tapped day in the top card and goes back to the average on a second tap', async () => {
    serve()
    render(<SummaryPage />)
    await screen.findByText('2 de 7 dias registrados')
    const monday = screen.getByRole('button', { name: /^segunda-feira, 7 de dezembro/ })

    fireEvent.click(monday)
    expect(monday).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'segunda-feira, 7 de dezembro' })).toBeInTheDocument()
    expect(screen.getByText('2.100 kcal')).toBeInTheDocument()
    expect(screen.queryByText('Sem registro neste dia.')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Média por dia' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^quarta-feira, 9 de dezembro/ }))
    expect(screen.getByRole('heading', { name: 'quarta-feira, 9 de dezembro' })).toBeInTheDocument()
    expect(screen.getByText('0 kcal')).toBeInTheDocument()
    expect(screen.getByText('Sem registro neste dia.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^quarta-feira, 9 de dezembro/ }))
    expect(screen.getByRole('heading', { name: 'Média por dia' })).toBeInTheDocument()
  })

  it('clears the selected day when the period changes', async () => {
    serve()
    render(<SummaryPage />)
    await screen.findByText('2 de 7 dias registrados')
    fireEvent.click(screen.getByRole('button', { name: /^segunda-feira, 7 de dezembro/ }))

    fireEvent.click(screen.getByRole('button', { name: 'Período anterior' }))
    await screen.findByText('Nenhum dia registrado')
    fireEvent.click(screen.getByRole('button', { name: 'Próximo período' }))

    const monday = await screen.findByRole('button', { name: /^segunda-feira, 7 de dezembro/ })
    expect(monday).toHaveAttribute('aria-pressed', 'false')
  })

  it('goes back one week and switches to the month', async () => {
    serve()
    render(<SummaryPage />)
    await screen.findByText('2 de 7 dias registrados')

    fireEvent.click(screen.getByRole('button', { name: 'Período anterior' }))
    expect(await screen.findByText('30 de nov. a 6 de dez.')).toBeInTheDocument()
    await waitFor(() => expect(calls('/api/diary/summary?from=2026-11-30&to=2026-12-06')).toHaveLength(1))
    expect(screen.getByRole('button', { name: 'Próximo período' })).toBeEnabled()

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Mês' }))
    expect(await screen.findByText('Novembro de 2026')).toBeInTheDocument()
    await waitFor(() => expect(calls('/api/diary/summary?from=2026-11-01&to=2026-11-30')).toHaveLength(1))
  })

  it('keeps the last period on screen until the next one arrives, then slides it in', async () => {
    let arrive: (response: Response) => void = () => {}
    fetchMock.mockImplementation(async (url) =>
      String(url) === WEEK ? jsonResponse(summary) : new Promise<Response>((resolve) => (arrive = resolve)),
    )
    render(<SummaryPage />)
    const logged = await screen.findByText('2 de 7 dias registrados')

    fireEvent.click(screen.getByRole('button', { name: 'Período anterior' }))

    expect(logged).toBeInTheDocument()
    expect(logged.parentElement).toHaveAttribute('aria-busy', 'true')
    await waitFor(() => expect(calls('/api/diary/summary?from=2026-11-30&to=2026-12-06')).toHaveLength(1))
    arrive(jsonResponse(empty))
    const next = await screen.findByText('Nenhum dia registrado')
    expect(next.closest('.enter-from-left')).not.toBeNull()
    expect(logged).not.toBeInTheDocument()
  })

  it('opens the current month when switching from the current week', async () => {
    serve()
    render(<SummaryPage />)
    await screen.findByText('2 de 7 dias registrados')

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Mês' }))

    expect(await screen.findByText('Dezembro de 2026')).toBeInTheDocument()
    await waitFor(() => expect(calls('/api/diary/summary?from=2026-12-01&to=2026-12-31')).toHaveLength(1))
    const month = await screen.findByText('Nenhum dia registrado')
    expect(month.closest('.enter-from-right')).not.toBeNull()
  })

  it('hides the comparison when the logged days followed no plan', async () => {
    serve((path) => jsonResponse(path === WEEK ? { ...summary, plannedDays: 0, plannedTotal: zeroMacros, plannedAverage: zeroMacros } : empty))
    render(<SummaryPage />)

    await screen.findByText('2 de 7 dias registrados')
    expect(screen.queryByText(/^plano/)).not.toBeInTheDocument()
  })

  it('does not compare the total when a logged day had no plan', async () => {
    serve(() => jsonResponse({ ...summary, plannedDays: 1 }))
    render(<SummaryPage />)

    expect(await screen.findByText('Sem comparação com o plano: há dias registrados sem plano.')).toBeInTheDocument()
    expect(screen.getByText('plano 1.900 kcal')).toBeInTheDocument()
    expect(screen.queryByText('plano 3.800 kcal')).not.toBeInTheDocument()
  })

  it('offers to try again when the summary fails', async () => {
    let fails = true
    serve(() => (fails ? jsonResponse({ status: 500, title: 'Problem', detail: 'Boom' }, 500) : jsonResponse(summary)))
    render(<SummaryPage />)

    expect(await screen.findByText('Não foi possível carregar o resumo')).toBeInTheDocument()
    fails = false
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByText('2 de 7 dias registrados')).toBeInTheDocument()
  })
})
