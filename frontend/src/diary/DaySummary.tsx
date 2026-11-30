import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatGrams, formatKcal, formatKcalDifference } from '../foods/formatNutrients.ts'
import type { DiaryDay, Macros } from './diaryApi.ts'
import { progressOf } from './diaryFormat.ts'

const MACRO_LABELS: { key: Exclude<keyof Macros, 'kcal'>; label: string }[] = [
  { key: 'protein', label: 'Proteína' },
  { key: 'carbohydrate', label: 'Carboidrato' },
  { key: 'fat', label: 'Gordura' },
]

function Bar({ label, value, target }: { label: string; value: number; target: number }) {
  const { percent, isOver } = progressOf(value, target)
  return (
    <Progress
      aria-label={label}
      value={percent}
      data-over={isOver}
      className="h-2 data-[over=true]:[&_[data-slot=progress-indicator]]:bg-over-target"
    />
  )
}

export function DaySummary({ day }: { day: DiaryDay }) {
  const { total, targets } = day
  const kcalOver = targets !== null && total.kcal > targets.kcal
  const hasPlan = day.plannedTotal.kcal > 0

  return (
    <Card className="gap-5 px-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Consumido</p>
          <p className="text-3xl font-semibold tracking-tight data-[over=true]:text-over-target" data-over={kcalOver}>
            {formatKcal(total.kcal)}
          </p>
        </div>
        {targets && <p className="text-sm text-muted-foreground">meta {formatKcal(targets.kcal)}</p>}
      </div>
      {targets && <Bar label="Calorias da meta" value={total.kcal} target={targets.kcal} />}
      <dl className="grid grid-cols-3 gap-3">
        {MACRO_LABELS.map(({ key, label }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="flex flex-col">
              <span className="text-sm font-medium">{formatGrams(total[key])}</span>
              {targets && <span className="text-xs text-muted-foreground">meta {formatGrams(targets[key])}</span>}
            </dd>
            {targets && <Bar label={`${label} da meta`} value={total[key]} target={targets[key]} />}
          </div>
        ))}
      </dl>
      {hasPlan && (
        <p className="text-sm text-muted-foreground">
          Plano {formatKcal(day.plannedTotal.kcal)} · {formatKcalDifference(day.differenceFromPlan.kcal)}
        </p>
      )}
    </Card>
  )
}
