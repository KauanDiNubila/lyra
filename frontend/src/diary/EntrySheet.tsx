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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { formatReference, quantityLabel } from '../foods/formatNutrients.ts'
import { useSubmit } from '../useSubmit.ts'
import { changeEntry, removeEntry, type DiaryEntry } from './diaryApi.ts'
import { planNote } from './diaryFormat.ts'
import { parseNumber } from '../numbers.ts'
import { buildChange, canRemove, canSkip } from './entryChange.ts'
import { suggestMeals } from './meals.ts'

type Props = {
  entry: DiaryEntry | null
  isOpen: boolean
  mealNames: string[]
  onClose: () => void
  onChanged: () => void
}

export function EntrySheet({ entry, isOpen, mealNames, onClose, onChanged }: Props) {
  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="glass mx-auto bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] max-w-lg rounded-t-3xl border-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {entry && <EntryForm key={entry.id} entry={entry} mealNames={mealNames} onChanged={onChanged} />}
      </SheetContent>
    </Sheet>
  )
}

function EntryForm({ entry, mealNames, onChanged }: { entry: DiaryEntry; mealNames: string[]; onChanged: () => void }) {
  const [amountText, setAmountText] = useState(String(entry.quantity.amount))
  const [mealName, setMealName] = useState(entry.mealName)
  const { run, isRunning, error } = useSubmit()
  const change = buildChange(entry, parseNumber(amountText), mealName)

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

  return (
    <form onSubmit={save} aria-label="Editar entrada" className="flex flex-col gap-4">
      <SheetHeader className="pb-0">
        <SheetTitle className="text-lg">{entry.foodName}</SheetTitle>
        <SheetDescription>{planNote(entry) ?? 'Extra, fora do plano'}</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-4 px-4">
        {error && <ErrorAlert title="Não foi possível salvar">{error}</ErrorAlert>}
        <FieldGroup className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="entry-amount">{quantityLabel(entry.quantity.unit)}</FieldLabel>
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
          <Field>
            <FieldLabel htmlFor="entry-meal">Refeição</FieldLabel>
            <Select value={mealName} onValueChange={setMealName}>
              <SelectTrigger id="entry-meal" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {suggestMeals(mealNames).map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </FieldGroup>
        <Button type="submit" size="lg" disabled={!change || isRunning}>
          {isRunning && <Spinner aria-hidden />}
          Salvar
        </Button>
        <div className="flex gap-2">
          {canSkip(entry) && (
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
