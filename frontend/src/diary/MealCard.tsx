import { ArrowLeftRight, Pencil, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { formatKcal, formatKcalDifference, formatReference } from '../foods/formatNutrients.ts'
import type { DiaryEntry, Meal } from './diaryApi.ts'
import { planNote, showsPlanDifference } from './diaryFormat.ts'

type Props = {
  meal: Meal
  onSelect: (entry: DiaryEntry) => void
  onAdd: () => void
  marking?: Marking
}

export type Marking = {
  onMeal: (mealName: string, eaten: boolean) => void
  onEntry: (entry: DiaryEntry, eaten: boolean) => void
  isBusy: boolean
}

function mealState(entries: DiaryEntry[]): boolean | 'indeterminate' | null {
  const markable = entries.filter((entry) => entry.origin !== 'SKIPPED')
  if (markable.length === 0) return null
  const eatenCount = markable.filter((entry) => entry.eaten).length
  if (eatenCount === markable.length) return true
  return eatenCount === 0 ? false : 'indeterminate'
}

export function MealCard({ meal, onSelect, onAdd, marking }: Props) {
  const hasPlan = showsPlanDifference(meal.entries, meal.differenceFromPlan.kcal)
  const state = mealState(meal.entries)

  return (
    <Card className="gap-0 py-0">
      <div className="flex items-center gap-3 px-4 pt-4 pb-1">
        <h2 className="flex-1 text-base font-semibold tracking-tight">{meal.name}</h2>
        <span className="text-sm font-semibold tabular-nums">{formatKcal(meal.total.kcal)}</span>
        {marking &&
          (state === null ? (
            <span className="size-4 shrink-0" />
          ) : (
            <Checkbox
              aria-label={`${meal.name} feita`}
              checked={state}
              disabled={marking.isBusy}
              onCheckedChange={(checked) => marking.onMeal(meal.name, checked === true)}
            />
          ))}
      </div>
      {hasPlan && (
        <p className="px-4 text-xs text-muted-foreground">
          Plano {formatKcal(meal.plannedTotal.kcal)} · {formatKcalDifference(meal.differenceFromPlan.kcal)}
        </p>
      )}
      <ul className="mt-2 divide-y border-t">
        {meal.entries.map((entry) => (
          <li key={entry.id} className="flex items-center transition-colors hover:bg-muted has-focus-visible:bg-muted">
            <EntryRow entry={entry} hasMark={marking !== undefined} onSelect={() => onSelect(entry)} />
            {marking && (
              <span className="flex shrink-0 pr-4">
                {entry.origin === 'SKIPPED' ? (
                  <span className="size-4" />
                ) : (
                  <Checkbox
                    className="bg-card"
                    aria-label={`${entry.foodName} comido`}
                    checked={entry.eaten}
                    disabled={marking.isBusy}
                    onCheckedChange={(checked) => marking.onEntry(entry, checked === true)}
                  />
                )}
              </span>
            )}
          </li>
        ))}
      </ul>
      <div className="border-t p-1.5">
        <Button
          variant="ghost"
          aria-label={`Adicionar em ${meal.name}`}
          className="h-10 w-full justify-start text-muted-foreground"
          onClick={onAdd}
        >
          <Plus aria-hidden />
          Adicionar
        </Button>
      </div>
    </Card>
  )
}

function EntryRow({ entry, hasMark, onSelect }: { entry: DiaryEntry; hasMark: boolean; onSelect: () => void }) {
  const isSkipped = entry.origin === 'SKIPPED'
  const note = entry.origin === 'PLANNED' ? null : planNote(entry)

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex min-h-14 w-full min-w-0 items-center gap-3 px-4 py-3 text-left focus-visible:outline-none',
        hasMark && 'pr-3',
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          data-skipped={isSkipped}
          className="truncate text-sm font-medium data-[skipped=true]:text-muted-foreground data-[skipped=true]:line-through"
        >
          {entry.foodName}
        </span>
        {note && <span className="truncate text-xs text-muted-foreground">{note}</span>}
      </span>
      <OriginMark entry={entry} />
      <span className="flex shrink-0 flex-col items-end gap-0.5 tabular-nums">
        <span className="text-sm">{formatKcal(entry.macros.kcal)}</span>
        <span className="text-xs text-muted-foreground">{formatReference(entry.quantity)}</span>
      </span>
    </button>
  )
}

function OriginMark({ entry }: { entry: DiaryEntry }) {
  if (entry.origin === 'EXTRA') return <Badge variant="outline">Extra</Badge>
  if (entry.origin === 'SWAPPED') return <ArrowLeftRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
  if (entry.origin === 'ADJUSTED') return <Pencil className="size-4 shrink-0 text-muted-foreground" aria-hidden />
  return null
}
