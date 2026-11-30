import { EvilLineChart } from '@/components/evilcharts/charts/recharts-line-chart'
import type { ChartConfig } from '@/components/evilcharts/ui/recharts-chart'
import { AVERAGE_DAYS, type TrendPoint } from './weightTrend.ts'
import { formatShortDate, roundToTenth } from './weightRules.ts'

const config = {
  kilograms: {
    label: 'Peso do dia (kg)',
    colors: { light: ['var(--muted-foreground)'], dark: ['var(--muted-foreground)'] },
  },
  average: {
    label: `Média de ${AVERAGE_DAYS} dias (kg)`,
    colors: { light: ['var(--accent)'], dark: ['var(--accent)'] },
  },
} satisfies ChartConfig

const MAX_POINTS_WITH_DOTS = 31

export default function WeightChart({ points }: { points: TrendPoint[] }) {
  const rows = points.map((point) => ({
    day: formatShortDate(point.date),
    kilograms: roundToTenth(point.kilograms),
    average: roundToTenth(point.average),
  }))

  return (
    <EvilLineChart data={rows} config={config} className="h-56 w-full" xDataKey="day" animationType="left-to-right">
      <EvilLineChart.Grid />
      <EvilLineChart.XAxis dataKey="day" />
      <EvilLineChart.YAxis domain={['dataMin - 1', 'dataMax + 1']} tickFormatter={(value: number) => String(Math.round(value))} />
      <EvilLineChart.Tooltip variant="frosted-glass" />
      <EvilLineChart.Line dataKey="kilograms" strokeWidth={1}>
        {rows.length <= MAX_POINTS_WITH_DOTS && <EvilLineChart.Dot variant="border" />}
      </EvilLineChart.Line>
      <EvilLineChart.Line dataKey="average" strokeWidth={2.5} glowing />
    </EvilLineChart>
  )
}
