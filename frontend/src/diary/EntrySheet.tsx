import { useState, type FormEvent } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { SHEET_WITH_SEARCH_STEP_CLASS } from '@/components/phoneSheet'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { usePanelSide } from '../useIsDesktop.ts'
import { FoodPicker } from '../foods/FoodPicker.tsx'
import type { Measure } from '../foods/foodApi.ts'
import { MeasurePicker } from '../foods/MeasurePicker.tsx'
import { formatGrams, formatGramsDifference, formatKcal, formatKcalDifference, formatQuantity, unitLabels } from '../foods/formatNutrients.ts'
import { toAmount, toCount } from '../foods/measures.ts'
import { useSubmit } from '../useSubmit.ts'
import { changeEntry, removeEntry, type DiaryEntry } from './diaryApi.ts'
import { MACRO_LABELS, planNote } from './diaryFormat.ts'
import { parseNumber } from '../numbers.ts'
import { buildChange, canRemove, canSkip, planOptionsOf, previewChange, referenceOf, type ChangePreview, type SwapFood } from './entryChange.ts'
import { QuantityStepper } from './QuantityStepper.tsx'

type Props = {
  entry: DiaryEntry | null
  isOpen: boolean
  onClose: () => void
  onChanged: () => void
}

export function EntrySheet({ entry, isOpen, onClose, onChanged }: Props) {
  const side = usePanelSide()

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={side} className={SHEET_WITH_SEARCH_STEP_CLASS}>
        {entry && <EntryForm key={entry.id} entry={entry} onChanged={onChanged} />}
      </SheetContent>
    </Sheet>
  )
}

function EntryForm({ entry, onChanged }: { entry: DiaryEntry; onChanged: () => void }) {
  const entryMeasure = entry.measure ?? null
  const [measure, setMeasure] = useState<Measure | null>(entryMeasure)
  const [amount, setAmount] = useState<number | null>(entry.quantity.amount)
  const [countText, setCountText] = useState(String(toCount(entry.quantity.amount, entryMeasure)))
  const [swapFor, setSwapFor] = useState<SwapFood | null>(null)
  const [isPicking, setIsPicking] = useState(false)
  const { run, isRunning, error } = useSubmit()
  const change = buildChange(entry, amount, swapFor, measure)
  const preview = previewChange(entry, amount, swapFor)
  const unit = swapFor?.referenceAmount.unit ?? entry.quantity.unit
  const options = planOptionsOf(entry)

  function pick(food: SwapFood) {
    setSwapFor(food)
    setMeasure(food.measure)
    showAmount(food.referenceAmount.amount, food.measure)
    setIsPicking(false)
  }

  function undoSwap() {
    setSwapFor(null)
    setMeasure(entryMeasure)
    showAmount(entry.quantity.amount, entryMeasure)
  }

  function showAmount(nextAmount: number, nextMeasure: Measure | null) {
    setAmount(nextAmount)
    setCountText(String(toCount(nextAmount, nextMeasure)))
  }

  function typeCount(text: string) {
    const count = parseNumber(text)
    setCountText(text)
    setAmount(count === null ? null : toAmount(count, measure))
  }

  function changeMeasure(next: Measure | null) {
    if (amount !== null) setCountText(String(toCount(amount, next)))
    setMeasure(next)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (change) void run(async () => {
      await changeEntry(entry.id, change)
      onChanged()
    })
  }

  function skip() {
    void run(async () => {
      await changeEntry(entry.id, { quantity: { amount: 0, unit: entry.quantity.unit } })
      onChanged()
    })
  }

  function remove() {
    void run(async () => {
      await removeEntry(entry.id)
      onChanged()
    })
  }

  if (isPicking) {
    return (
      <div className="flex flex-col gap-4">
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg">Trocar {entry.foodName}</SheetTitle>
          <SheetDescription>Escolha o alimento que você comeu no lugar.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 px-4">
          <FoodPicker
            onSelect={(food) => pick({ ...food, measure: null })}
            whenEmpty={
              <p className="text-sm text-muted-foreground">
                Nenhum alimento encontrado. Para um alimento novo, use Adicionar no card da refeição e depois exclua esta entrada.
              </p>
            }
            backLabel="Voltar"
            onBack={() => setIsPicking(false)}
          />
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={save} aria-label="Editar entrada" className="flex flex-col gap-4">
      <SheetHeader className="pb-0">
        <SheetTitle className="text-lg">{swapFor ? swapFor.name : entry.foodName}</SheetTitle>
        <SheetDescription>{swapFor ? `No lugar de ${entry.foodName}` : (planNote(entry) ?? 'Extra, fora do plano')}</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-4 px-4">
        {error && <ErrorAlert title="Não foi possível salvar">{error}</ErrorAlert>}
        {options.length > 0 && <PlanOptions options={options} chosen={swapFor} onChoose={pick} />}
        <Field>
          <FieldLabel htmlFor="entry-amount">Quantidade ({measure ? measure.pluralName : unitLabels[unit]})</FieldLabel>
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1">
              <QuantityStepper
                id="entry-amount"
                amountText={countText}
                unitLabel={measure ? measure.name : unitLabels[unit]}
                onChange={typeCount}
              />
            </div>
            <MeasurePicker
              foodId={swapFor?.id ?? entry.foodId}
              foodName={swapFor?.name ?? entry.foodName}
              unit={unit}
              value={measure}
              onChange={changeMeasure}
            />
          </div>
        </Field>
        <PreviewBox preview={preview} comparedTo={referenceOf(entry)} />
        <Button type="submit" size="lg" disabled={!change || isRunning}>
          {isRunning && <Spinner aria-hidden />}
          Salvar
        </Button>
        {swapFor ? (
          <Button type="button" variant="ghost" onClick={undoSwap}>
            Desfazer a troca
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={() => setIsPicking(true)}>
            Trocar alimento
          </Button>
        )}
        <div className="flex gap-2">
          {canSkip(entry) && !swapFor && (
            <Button type="button" variant="outline" className="flex-1" disabled={isRunning} onClick={skip}>
              Pular
            </Button>
          )}
          {canRemove(entry) && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="ghost" className="flex-1 text-destructive" disabled={isRunning}>
                  Excluir
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir do diário?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {entry.foodName} ({formatQuantity(entry.quantity, entry.measure)}) sai de {entry.mealName}.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={remove}>
                    Excluir
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>
    </form>
  )
}

function PlanOptions({ options, chosen, onChoose }: { options: SwapFood[]; chosen: SwapFood | null; onChoose: (option: SwapFood) => void }) {
  return (
    <section aria-label="Opções do plano" className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">Opções do plano</h3>
      <ul className="flex flex-col divide-y rounded-xl border bg-card/60">
        {options.map((option) => (
          <li key={option.id}>
            <button
              type="button"
              aria-pressed={chosen?.id === option.id}
              onClick={() => onChoose(option)}
              className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-muted aria-pressed:bg-muted aria-pressed:font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="min-w-0 flex-1 truncate">{option.name}</span>
              <span className="flex shrink-0 flex-col items-end tabular-nums">
                <span>{formatKcal(option.nutrients.kcal)}</span>
                <span className="text-xs text-muted-foreground">{formatQuantity(option.referenceAmount, option.measure)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PreviewBox({ preview, comparedTo }: { preview: ChangePreview | null; comparedTo: ChangePreview['comparedTo'] }) {
  const isSame = preview !== null && Math.round(preview.difference.kcal * 10) === 0
  const hasDifference = preview !== null && !isSame
  const reference = comparedTo === 'plan' ? 'plano' : 'registrado'
  return (
    <div role="status" aria-label="Prévia da mudança" className="flex flex-col gap-3 rounded-xl border bg-card/60 px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-muted-foreground">Fica com</span>
        <span className="text-lg font-semibold tabular-nums">{preview ? formatKcal(preview.macros.kcal) : '—'}</span>
      </div>
      <p className="min-h-5 text-sm text-muted-foreground">
        {hasDifference ? (
          <>
            <span className="font-semibold text-foreground tabular-nums">{formatKcalDifference(preview.difference.kcal)}</span> em
            relação ao {reference}
          </>
        ) : (
          isSame && `Igual ao ${reference}`
        )}
      </p>
      <dl className="grid grid-cols-3 gap-2 border-t pt-3">
        {MACRO_LABELS.map(({ key, label }) => (
          <div key={key} className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="flex flex-col tabular-nums">
              <span className="text-sm font-medium">{preview ? formatGrams(preview.macros[key]) : '—'}</span>
              <span className="min-h-4 text-xs text-muted-foreground">{hasDifference && formatGramsDifference(preview.difference[key])}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
