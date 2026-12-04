import { useState, type FormEvent } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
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
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { usePanelSide } from '../useIsDesktop.ts'
import type { Food } from '../foods/foodApi.ts'
import { FoodPicker } from '../foods/FoodPicker.tsx'
import { formatGrams, formatGramsDifference, formatKcal, formatKcalDifference, formatReference, quantityLabel } from '../foods/formatNutrients.ts'
import { useSubmit } from '../useSubmit.ts'
import { changeEntry, removeEntry, type DiaryEntry } from './diaryApi.ts'
import { MACRO_LABELS, planNote } from './diaryFormat.ts'
import { parseNumber } from '../numbers.ts'
import { buildChange, canRemove, canSkip, previewChange, referenceOf, type ChangePreview } from './entryChange.ts'
import { MealSelect } from './MealSelect.tsx'
import { QuantityStepper } from './QuantityStepper.tsx'

type Props = {
  entry: DiaryEntry | null
  isOpen: boolean
  mealNames: string[]
  onClose: () => void
  onChanged: () => void
}

export function EntrySheet({ entry, isOpen, mealNames, onClose, onChanged }: Props) {
  const side = usePanelSide()

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={side}
        className="glass border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] data-[side=bottom]:mx-auto data-[side=bottom]:max-h-[calc(var(--visual-height,100dvh)*0.9)] data-[side=bottom]:overflow-y-auto data-[side=bottom]:max-w-lg data-[side=bottom]:rounded-t-3xl data-[side=bottom]:pb-[max(1rem,env(safe-area-inset-bottom))] data-[side=right]:w-full data-[side=right]:overflow-y-auto data-[side=right]:sm:max-w-md"
      >
        {entry && <EntryForm key={entry.id} entry={entry} mealNames={mealNames} onChanged={onChanged} />}
      </SheetContent>
    </Sheet>
  )
}

function EntryForm({ entry, mealNames, onChanged }: { entry: DiaryEntry; mealNames: string[]; onChanged: () => void }) {
  const [amountText, setAmountText] = useState(String(entry.quantity.amount))
  const [mealName, setMealName] = useState(entry.mealName)
  const [swapFor, setSwapFor] = useState<Food | null>(null)
  const [isPicking, setIsPicking] = useState(false)
  const { run, isRunning, error } = useSubmit()
  const amount = parseNumber(amountText)
  const change = buildChange(entry, amount, mealName, swapFor)
  const preview = previewChange(entry, amount, swapFor)
  const unit = swapFor?.referenceAmount.unit ?? entry.quantity.unit

  function pick(food: Food) {
    setSwapFor(food)
    setAmountText(String(food.referenceAmount.amount))
    setIsPicking(false)
  }

  function undoSwap() {
    setSwapFor(null)
    setAmountText(String(entry.quantity.amount))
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
            onSelect={pick}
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
        <FieldGroup className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="entry-amount">{quantityLabel(unit)}</FieldLabel>
            <QuantityStepper id="entry-amount" amountText={amountText} unit={unit} onChange={setAmountText} />
          </Field>
          <MealSelect id="entry-meal" value={mealName} mealNames={mealNames} onChange={setMealName} />
        </FieldGroup>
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
                    {entry.foodName} ({formatReference(entry.quantity)}) sai de {entry.mealName}.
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
