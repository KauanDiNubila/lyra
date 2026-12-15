import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDayOfMonth, formatFullDate, formatWeekday, todayIso } from '../diary/dates.ts'
import { fetchSummary, type DiarySummary, type Macros, type SummaryDay } from '../diary/diaryApi.ts'
import { MacroCard } from '../diary/MacroCard.tsx'
import { formatKcal } from '../foods/formatNutrients.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { ENTER_CLASS } from '../useDirection.ts'
import { useShownResource } from '../useShownResource.ts'
import { datesOf, includes, isPeriodKind, periodLabel, periodOf, shiftPeriod, type Period } from './periods.ts'

const NO_MACROS: Macros = { kcal: 0, protein: 0, carbohydrate: 0, fat: 0 }

type LoadedSummary = { totals: DiarySummary; period: Period }

function positionOf({ period }: LoadedSummary): string {
  return `${period.kind === 'week' ? 0 : 1}:${period.from}`
}

export function SummaryPage() {
  const [period, setPeriod] = useState<Period>(() => periodOf('week', todayIso()))
  const { resource: summary, reload } = useAsyncResource(`summary:${period.from}:${period.to}`, async (signal) => ({
    totals: await fetchSummary(period.from, period.to, signal),
    period,
  }))
  const isCurrent = includes(period, todayIso())
  const visible = useShownResource(summary, positionOf)
  const isLoading = summary.status === 'loading'

  function changeKind(kind: string) {
    if (isPeriodKind(kind)) setPeriod(periodOf(kind, isCurrent ? todayIso() : period.from))
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Resumo</h1>
      <Tabs value={period.kind} onValueChange={changeKind}>
        <TabsList aria-label="Período" className="w-full">
          <TabsTrigger value="week">Semana</TabsTrigger>
          <TabsTrigger value="month">Mês</TabsTrigger>
        </TabsList>
      </Tabs>
      <nav aria-label="Períodos" className="glass flex items-center gap-1 rounded-2xl p-1.5">
        <Button variant="ghost" size="icon-lg" className="shrink-0 rounded-xl" onClick={() => setPeriod(shiftPeriod(period, -1))}>
          <ChevronLeft aria-hidden />
          <span className="sr-only">Período anterior</span>
        </Button>
        <p aria-live="polite" className="flex-1 text-center font-medium">
          {periodLabel(period)}
        </p>
        <Button
          variant="ghost"
          size="icon-lg"
          className="shrink-0 rounded-xl"
          disabled={isCurrent}
          onClick={() => setPeriod(shiftPeriod(period, 1))}
        >
          <ChevronRight aria-hidden />
          <span className="sr-only">Próximo período</span>
        </Button>
      </nav>
      {isLoading && visible === null && <Spinner className="mx-auto my-8 size-6 text-muted-foreground" aria-label="Carregando o resumo" />}
      {summary.status === 'error' && (
        <div className="flex flex-col gap-2">
          <ErrorAlert title="Não foi possível carregar o resumo">{summary.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}
      {visible && (
        <div
          key={visible.key}
          aria-busy={isLoading}
          inert={isLoading}
          className={`flex flex-col gap-6 transition-opacity aria-busy:opacity-60 ${visible.direction ? ENTER_CLASS[visible.direction] : ''}`}
        >
          <SummaryContent summary={visible.data.totals} period={visible.data.period} />
        </div>
      )}
    </div>
  )
}

function SummaryContent({ summary, period }: { summary: DiarySummary; period: Period }) {
  const dayCount = datesOf(period).length
  const [selected, setSelected] = useState<string | null>(null)
  const selectedDay = summary.days.find((day) => day.date === selected)

  if (summary.loggedDays === 0) {
    return (
      <Empty className="rounded-xl border bg-card">
        <EmptyHeader>
          <EmptyTitle>Nenhum dia registrado</EmptyTitle>
          <EmptyDescription>Marque o que comeu na aba Hoje e o resumo deste período aparece aqui.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const card = selected
    ? {
        title: formatFullDate(selected),
        eaten: selectedDay?.eaten ?? NO_MACROS,
        target: selectedDay && selectedDay.planned.kcal > 0 ? selectedDay.planned : null,
      }
    : { title: 'Média por dia', eaten: summary.eatenAverage, target: summary.plannedDays > 0 ? summary.plannedAverage : null }

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {summary.loggedDays} de {dayCount} {dayCount === 1 ? 'dia registrado' : 'dias registrados'}
      </p>
      <div key={selected} className="animate-in duration-200 fade-in motion-reduce:animate-none">
        <MacroCard title={card.title} eaten={card.eaten} target={card.target} targetWord="plano" barSuffix={`do plano: ${card.title}`}>
          {selected && !selectedDay?.eaten.kcal && <p className="text-sm text-muted-foreground">Sem registro neste dia.</p>}
        </MacroCard>
      </div>
      <KcalByDay period={period} days={summary.days} selected={selected} onSelect={setSelected} />
      <MacroCard
        title="Total do período"
        eaten={summary.eatenTotal}
        target={summary.plannedDays === summary.loggedDays ? summary.plannedTotal : null}
        targetWord="plano"
        barSuffix="do plano: Total do período"
      >
        {summary.plannedDays > 0 && summary.plannedDays < summary.loggedDays && (
          <p className="text-sm text-muted-foreground">Sem comparação com o plano: há dias registrados sem plano.</p>
        )}
      </MacroCard>
    </>
  )
}

type KcalByDayProps = {
  period: Period
  days: SummaryDay[]
  selected: string | null
  onSelect: (date: string | null) => void
}

function KcalByDay({ period, days, selected, onSelect }: KcalByDayProps) {
  const byDate = new Map(days.map((day) => [day.date, day]))
  const highest = Math.max(1, ...days.flatMap((day) => [day.eaten.kcal, day.planned.kcal]))
  const isWeek = period.kind === 'week'

  function kcalOf(date: string) {
    const day = byDate.get(date)
    return { eaten: day?.eaten.kcal ?? 0, planned: day?.planned.kcal ?? 0 }
  }

  function describe(date: string): string {
    const { eaten, planned } = kcalOf(date)
    return [formatFullDate(date), eaten > 0 ? formatKcal(eaten) : 'sem registro', planned > 0 ? `plano ${formatKcal(planned)}` : null]
      .filter(Boolean)
      .join(', ')
  }

  return (
    <Card className="gap-4 px-5">
      <h2 className="text-sm text-muted-foreground">Calorias por dia</h2>
      <ol aria-label="Calorias por dia" className="flex h-36 items-end gap-0.5">
        {datesOf(period).map((date, index) => {
          const { eaten, planned } = kcalOf(date)
          return (
            <li key={date} className="relative flex h-full min-w-0 flex-1">
              <button
                type="button"
                aria-pressed={selected === date}
                onClick={() => onSelect(selected === date ? null : date)}
                className="flex h-full min-w-0 flex-1 flex-col items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="sr-only">{describe(date)}</span>
                <div
                  aria-hidden
                  className={`relative w-full flex-1 transition-opacity duration-200 motion-reduce:transition-none ${selected && selected !== date ? 'opacity-40' : ''}`}
                >
                  {planned > 0 && (
                    <div
                      className="absolute inset-x-0 border-t border-dashed border-muted-foreground"
                      style={{ bottom: `${(planned / highest) * 100}%` }}
                    />
                  )}
                  <div
                    className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-8 rounded-t-sm origin-bottom bg-primary transition-[height,scale] duration-500 ease-out motion-reduce:transition-none starting:scale-y-0 data-[over=true]:bg-over-target"
                    data-over={planned > 0 && eaten > planned}
                    style={{ height: `${(eaten / highest) * 100}%` }}
                  />
                </div>
                <span aria-hidden className="h-4 text-[0.65rem] text-muted-foreground uppercase">
                  {isWeek ? formatWeekday(date) : index % 7 === 0 ? formatDayOfMonth(date) : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <p className="text-xs text-muted-foreground">A linha tracejada é o plano de cada dia. Toque em um dia para vê-lo no card de cima e toque de novo para voltar à média.</p>
    </Card>
  )
}
