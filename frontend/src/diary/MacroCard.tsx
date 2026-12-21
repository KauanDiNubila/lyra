import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatGrams, formatKcal } from '../foods/formatNutrients.ts'
import type { Macros } from './diaryApi.ts'
import { MACRO_LABELS, progressOf } from './diaryFormat.ts'

function Bar({ label, value, target }: { label: string; value: number; target: number }) {
  const { percent, isOver } = progressOf(value, target)
  return <Progress aria-label={label} value={percent} className="h-2" indicatorClassName={isOver ? 'bg-over-target' : undefined} />
}

type Props = {
  title: string
  eaten: Macros
  target: Macros | null
  targetWord: 'meta' | 'plano'
  barSuffix: string
  children?: ReactNode
}

export function MacroCard({ title, eaten, target, targetWord, barSuffix, children }: Props) {
  return (
    <Card className="gap-5 px-5">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm text-muted-foreground">{title}</h2>
          <p
            className="text-3xl font-semibold tracking-tight whitespace-nowrap data-[over=true]:text-over-target"
            data-over={target !== null && eaten.kcal > target.kcal}
          >
            {formatKcal(eaten.kcal)}
          </p>
        </div>
        {target && (
          <p className="shrink-0 text-sm whitespace-nowrap text-muted-foreground">
            {targetWord} {formatKcal(target.kcal)}
          </p>
        )}
      </div>
      {target && <Bar label={`Calorias ${barSuffix}`} value={eaten.kcal} target={target.kcal} />}
      <dl className="grid grid-cols-3 gap-3">
        {MACRO_LABELS.map(({ key, label }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="flex flex-col">
              <span className="text-sm font-medium">{formatGrams(eaten[key])}</span>
              {target && (
                <span className="text-xs text-muted-foreground">
                  {targetWord} {formatGrams(target[key])}
                </span>
              )}
            </dd>
            {target && <Bar label={`${label} ${barSuffix}`} value={eaten[key]} target={target[key]} />}
          </div>
        ))}
      </dl>
      {children}
    </Card>
  )
}
