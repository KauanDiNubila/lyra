import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDayOfMonth, formatFullDate, formatWeekday, todayIso } from '../diary/dates.ts'
import { fetchSummary, type DiarySummary, type Macros, type SummaryDay } from '../diary/diaryApi.ts'
import { MACRO_LABELS, progressOf } from '../diary/diaryFormat.ts'
import { formatGrams, formatKcal } from '../foods/formatNutrients.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { datesOf, includes, isPeriodKind, periodLabel, periodOf, shiftPeriod, type Period } from './periods.ts'

export function SummaryPage() {
  const [period, setPeriod] = useState<Period>(() => periodOf('week', todayIso()))
  const { resource: summary, reload } = useAsyncResource(`summary:${period.from}:${period.to}`, (signal) =>
    fetchSummary(period.from, period.to, signal),
  )
  const isCurrent = includes(period, todayIso())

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
      {summary.status === 'loading' && <Spinner className="mx-auto my-8 size-6 text-muted-foreground" aria-label="Carregando o resumo" />}
      {summary.status === 'error' && (
        <div className="flex flex-col gap-2">
          <ErrorAlert title="Não foi possível carregar o resumo">{summary.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}
      {summary.status === 'success' && <SummaryContent summary={summary.data} period={period} />}
    </div>
  )
}

function SummaryContent({ summary, period }: { summary: DiarySummary; period: Period }) {
  const dayCount = datesOf(period).length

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

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {summary.loggedDays} de {dayCount} {dayCount === 1 ? 'dia registrado' : 'dias registrados'}
      </p>
      <Comparison title="Média por dia" eaten={summary.eatenAverage} planned={summary.plannedAverage} />
      <KcalByDay period={period} days={summary.days} />
      <Comparison title="Total do período" eaten={summary.eatenTotal} planned={summary.plannedTotal} />
    </>
  )
}

function Bar({ label, value, target }: { label: string; value: number; target: number }) {
  const { percent, isOver } = progressOf(value, target)
  return <Progress aria-label={label} value={percent} className="h-2" indicatorClassName={isOver ? 'bg-over-target' : undefined} />
}

function Comparison({ title, eaten, planned }: { title: string; eaten: Macros; planned: Macros }) {
  const hasPlan = planned.kcal > 0

  return (
    <Card className="gap-5 px-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-sm text-muted-foreground">{title}</h2>
          <p
            className="text-3xl font-semibold tracking-tight data-[over=true]:text-over-target"
            data-over={hasPlan && eaten.kcal > planned.kcal}
          >
            {formatKcal(eaten.kcal)}
          </p>
        </div>
        {hasPlan && <p className="text-sm text-muted-foreground">plano {formatKcal(planned.kcal)}</p>}
      </div>
      {hasPlan && <Bar label={`Calorias do plano: ${title}`} value={eaten.kcal} target={planned.kcal} />}
      <dl className="grid grid-cols-3 gap-3">
        {MACRO_LABELS.map(({ key, label }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="flex flex-col">
              <span className="text-sm font-medium">{formatGrams(eaten[key])}</span>
              {hasPlan && <span className="text-xs text-muted-foreground">plano {formatGrams(planned[key])}</span>}
            </dd>
            {hasPlan && <Bar label={`${label} do plano: ${title}`} value={eaten[key]} target={planned[key]} />}
          </div>
        ))}
      </dl>
    </Card>
  )
}

function KcalByDay({ period, days }: { period: Period; days: SummaryDay[] }) {
  const byDate = new Map(days.map((day) => [day.date, day]))
  const highest = Math.max(1, ...days.flatMap((day) => [day.eaten.kcal, day.planned.kcal]))
  const isWeek = period.kind === 'week'

  return (
    <Card className="gap-4 px-5">
      <h2 className="text-sm text-muted-foreground">Calorias por dia</h2>
      <ol aria-label="Calorias por dia" className="flex h-36 items-end gap-0.5">
        {datesOf(period).map((date, index) => {
          const day = byDate.get(date)
          const eaten = day?.eaten.kcal ?? 0
          const planned = day?.planned.kcal ?? 0
          const description = [
            formatFullDate(date),
            eaten > 0 ? formatKcal(eaten) : 'sem registro',
            planned > 0 ? `plano ${formatKcal(planned)}` : null,
          ]
            .filter(Boolean)
            .join(', ')
          return (
            <li key={date} aria-label={description} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1">
              <div aria-hidden className="relative w-full flex-1">
                {planned > 0 && (
                  <div
                    className="absolute inset-x-0 border-t border-dashed border-muted-foreground"
                    style={{ bottom: `${(planned / highest) * 100}%` }}
                  />
                )}
                <div
                  className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-8 rounded-t-sm bg-primary transition-[height] duration-300 motion-reduce:transition-none data-[over=true]:bg-over-target"
                  data-over={planned > 0 && eaten > planned}
                  style={{ height: `${(eaten / highest) * 100}%` }}
                />
              </div>
              <span aria-hidden className="h-4 text-[0.65rem] text-muted-foreground uppercase">
                {isWeek ? formatWeekday(date) : index % 7 === 0 ? formatDayOfMonth(date) : ''}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="text-xs text-muted-foreground">A linha tracejada é o plano de cada dia.</p>
    </Card>
  )
}
