import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatGrams, formatKcal, formatKcalDifference } from '../foods/formatNutrients.ts'
import type { DiaryDay, Macros } from './diaryApi.ts'
import { differsFromPlan, followsPlan, progressOf } from './diaryFormat.ts'

const MACRO_LABELS: { key: Exclude<keyof Macros, 'kcal'>; label: string }[] = [
  { key: 'protein', label: 'Proteína' },
  { key: 'carbohydrate', label: 'Carboidrato' },
  { key: 'fat', label: 'Gordura' },
]

const RING_SIZE = 184
const RING_STROKE = 14
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

function CaloriesRing({ consumed, target }: { consumed: number; target: number | null }) {
  const { percent, isOver } = target === null ? { percent: 0, isOver: false } : progressOf(consumed, target)
  const color = isOver ? 'var(--over-target)' : 'var(--accent)'
  const remaining = target === null ? null : target - consumed

  return (
    <div className="relative mx-auto" style={{ width: RING_SIZE, height: RING_SIZE }}>
      <svg width={RING_SIZE} height={RING_SIZE} className="-rotate-90 overflow-visible" aria-hidden>
        <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_RADIUS} fill="none" stroke="var(--muted)" strokeWidth={RING_STROKE} />
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - percent / 100)}
          style={{ filter: `drop-shadow(0 0 3px color-mix(in oklab, ${color} 45%, transparent))` }}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {remaining === null ? (
          <>
            <span className="text-3xl font-semibold tracking-tight tabular-nums">{formatKcal(consumed)}</span>
            <span className="text-sm text-muted-foreground">consumidas</span>
          </>
        ) : (
          <>
            <span className="text-sm text-muted-foreground">{isOver ? 'acima da meta' : 'faltam'}</span>
            <span className="text-3xl font-semibold tracking-tight tabular-nums data-[over=true]:text-over-target" data-over={isOver}>
              {formatKcal(Math.abs(remaining))}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatKcal(consumed)} de {formatKcal(target ?? 0)}
            </span>
          </>
        )}
      </div>
    </div>
  )
}

export function DayPanel({ day }: { day: DiaryDay }) {
  const { total, targets } = day
  const hasPlan = followsPlan(day.meals.flatMap((meal) => meal.entries)) && differsFromPlan(day.differenceFromPlan.kcal)

  return (
    <Card aria-label="Resumo do dia" className="gap-6 px-6 py-6">
      <CaloriesRing consumed={total.kcal} target={targets?.kcal ?? null} />
      <dl className="flex flex-col gap-4">
        {MACRO_LABELS.map(({ key, label }) => {
          const { percent, isOver } = targets ? progressOf(total[key], targets[key]) : { percent: 0, isOver: false }
          return (
            <div key={key} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="tabular-nums">
                  <span className="text-lg font-semibold">{formatGrams(total[key])}</span>
                  {targets && <span className="text-sm text-muted-foreground"> / {formatGrams(targets[key])}</span>}
                </dd>
              </div>
              {targets && (
                <Progress
                  aria-label={`${label} da meta`}
                  value={percent}
                  className="h-2.5"
                  indicatorClassName={isOver ? 'bg-over-target' : 'bg-foreground'}
                />
              )}
            </div>
          )
        })}
      </dl>
      {hasPlan && (
        <div className="flex items-baseline justify-between gap-3 border-t pt-4 text-sm">
          <span className="text-muted-foreground">Plano {formatKcal(day.plannedTotal.kcal)}</span>
          <span className="font-medium tabular-nums">{formatKcalDifference(day.differenceFromPlan.kcal)}</span>
        </div>
      )}
    </Card>
  )
}
