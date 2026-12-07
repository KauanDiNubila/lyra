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
    colors: { light: ['var(--primary)'], dark: ['var(--primary)'] },
  },
} satisfies ChartConfig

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
      <EvilLineChart.YAxis
        allowDecimals={false}
        domain={[(lowest: number) => Math.floor(lowest - 1), (highest: number) => Math.ceil(highest + 1)]}
      />
      <EvilLineChart.Tooltip variant="frosted-glass" />
      <EvilLineChart.Line dataKey="kilograms" strokeWidth={1}>
        <EvilLineChart.ActiveDot variant="border" />
      </EvilLineChart.Line>
      <EvilLineChart.Line dataKey="average" strokeWidth={2.5} glowing>
        <EvilLineChart.ActiveDot variant="colored-border" />
      </EvilLineChart.Line>
    </EvilLineChart>
  )
}
