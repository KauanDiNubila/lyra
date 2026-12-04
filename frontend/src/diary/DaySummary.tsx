import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatGrams, formatKcal, formatKcalDifference } from '../foods/formatNutrients.ts'
import type { DiaryDay } from './diaryApi.ts'
import { MACRO_LABELS, progressOf, showsPlanDifference } from './diaryFormat.ts'

function Bar({ label, value, target }: { label: string; value: number; target: number }) {
  const { percent, isOver } = progressOf(value, target)
  return (
    <Progress
      aria-label={label}
      value={percent}
      className="h-2"
      indicatorClassName={isOver ? 'bg-over-target' : undefined}
    />
  )
}

export function DaySummary({ day }: { day: DiaryDay }) {
  const { eatenTotal: eaten, targets } = day
  const kcalOver = targets !== null && eaten.kcal > targets.kcal
  const hasPlan = showsPlanDifference(day.meals.flatMap((meal) => meal.entries), day.differenceFromPlan.kcal)

  return (
    <Card className="gap-5 px-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Consumido</p>
          <p className="text-3xl font-semibold tracking-tight data-[over=true]:text-over-target" data-over={kcalOver}>
            {formatKcal(eaten.kcal)}
          </p>
        </div>
        {targets && <p className="text-sm text-muted-foreground">meta {formatKcal(targets.kcal)}</p>}
      </div>
      {targets && <Bar label="Calorias da meta" value={eaten.kcal} target={targets.kcal} />}
      <dl className="grid grid-cols-3 gap-3">
        {MACRO_LABELS.map(({ key, label }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="flex flex-col">
              <span className="text-sm font-medium">{formatGrams(eaten[key])}</span>
              {targets && <span className="text-xs text-muted-foreground">meta {formatGrams(targets[key])}</span>}
            </dd>
            {targets && <Bar label={`${label} da meta`} value={eaten[key]} target={targets[key]} />}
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
