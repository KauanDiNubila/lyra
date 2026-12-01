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
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { useIsDesktop } from '../useIsDesktop.ts'
import type { Food } from '../foods/foodApi.ts'
import { FoodPicker } from '../foods/FoodPicker.tsx'
import { formatReference, quantityLabel } from '../foods/formatNutrients.ts'
import { useSubmit } from '../useSubmit.ts'
import { changeEntry, removeEntry, type DiaryEntry } from './diaryApi.ts'
import { planNote } from './diaryFormat.ts'
import { parseNumber } from '../numbers.ts'
import { buildChange, canRemove, canSkip } from './entryChange.ts'
import { MealSelect } from './MealSelect.tsx'

type Props = {
  entry: DiaryEntry | null
  isOpen: boolean
  mealNames: string[]
  onClose: () => void
  onChanged: () => void
}

export function EntrySheet({ entry, isOpen, mealNames, onClose, onChanged }: Props) {
  const isDesktop = useIsDesktop()

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={isDesktop ? 'right' : 'bottom'}
        className="glass border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] data-[side=bottom]:mx-auto data-[side=bottom]:max-w-lg data-[side=bottom]:rounded-t-3xl data-[side=bottom]:pb-[max(1rem,env(safe-area-inset-bottom))] data-[side=right]:w-full data-[side=right]:overflow-y-auto data-[side=right]:sm:max-w-md"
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
  const change = buildChange(entry, parseNumber(amountText), mealName, swapFor)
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
            <Input
              id="entry-amount"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
            />
          </Field>
          <MealSelect id="entry-meal" value={mealName} mealNames={mealNames} onChange={setMealName} />
        </FieldGroup>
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
