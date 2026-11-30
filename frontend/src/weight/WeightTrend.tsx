import { lazy, Suspense, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { todayIso } from '../diary/dates.ts'
import type { Weight } from './weightApi.ts'
import { formatKilograms } from './weightRules.ts'
import { AVERAGE_DAYS, isPeriodKey, PERIODS, trendOf, withinPeriod, type PeriodKey } from './weightTrend.ts'

const WeightChart = lazy(() => import('./WeightChart.tsx'))

export function WeightTrend({ weights }: { weights: Weight[] }) {
  const [period, setPeriod] = useState<PeriodKey>('30')
  const trend = trendOf(weights)
  const points = withinPeriod(trend, period, todayIso())
  const latest = trend.at(-1)

  return (
    <Card className="gap-4 px-4">
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-sm text-muted-foreground">Média de {AVERAGE_DAYS} dias</h2>
          <p className="text-3xl font-semibold tracking-tight whitespace-nowrap">{latest ? formatKilograms(Math.round(latest.average * 10) / 10) : '—'}</p>
        </div>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          aria-label="Período"
          className="w-full"
          value={period}
          onValueChange={(value) => isPeriodKey(value) && setPeriod(value)}
        >
          {PERIODS.map(({ key, label }) => (
            <ToggleGroupItem key={key} value={key} className="flex-1 data-[state=on]:bg-accent data-[state=on]:text-accent-foreground">
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      {points.length >= 2 ? (
        <Suspense fallback={<Spinner className="mx-auto my-20 size-6 text-muted-foreground" aria-label="Carregando o gráfico" />}>
          <WeightChart points={points} />
        </Suspense>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Registre pelo menos dois pesos neste período para ver a tendência.
        </p>
      )}
    </Card>
  )
}
