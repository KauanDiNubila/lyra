import { useState, type FormEvent } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { usePanelSide } from '../useIsDesktop.ts'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BarcodeLookup } from '../foods/BarcodeLookup.tsx'
import type { Food } from '../foods/foodApi.ts'
import { FoodSearch } from '../foods/FoodSearch.tsx'
import { formatMacros, quantityLabel } from '../foods/formatNutrients.ts'
import { useSubmit } from '../useSubmit.ts'
import { addEntry } from './diaryApi.ts'
import { parseNumber } from '../numbers.ts'
import { buildNewEntry } from './entryChange.ts'
import { MealSelect } from './MealSelect.tsx'
import { QuickAddForm } from './QuickAddForm.tsx'

type Props = {
  date: string
  mealName: string
  isOpen: boolean
  mealNames: string[]
  onClose: () => void
  onAdded: () => void
}

export function AddSheet({ date, mealName, isOpen, mealNames, onClose, onAdded }: Props) {
  const side = usePanelSide()

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={side}
        className="glass overflow-y-auto border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] data-[side=bottom]:mx-auto data-[side=bottom]:max-h-[calc(var(--visual-height,100dvh)*0.9)] data-[side=bottom]:max-w-lg data-[side=bottom]:rounded-t-3xl data-[side=bottom]:pb-[max(1rem,env(safe-area-inset-bottom))] data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg">Adicionar ao diário</SheetTitle>
          <SheetDescription>Busque o alimento, leia o código de barras ou digite os valores.</SheetDescription>
        </SheetHeader>
        <AddForm date={date} initialMeal={mealName} mealNames={mealNames} onAdded={onAdded} />
      </SheetContent>
    </Sheet>
  )
}

type Tab = 'search' | 'barcode' | 'quick'

function isTab(value: string): value is Tab {
  return value === 'search' || value === 'barcode' || value === 'quick'
}

function AddForm({ date, initialMeal, mealNames, onAdded }: { date: string; initialMeal: string; mealNames: string[]; onAdded: () => void }) {
  const [mealName, setMealName] = useState(initialMeal)
  const [tab, setTab] = useState<Tab>('search')
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<Food | null>(null)

  const quickAddButton = (
    <Button type="button" variant="outline" onClick={() => setTab('quick')}>
      Adicionar rápido
    </Button>
  )

  return (
    <div className="flex flex-col gap-4 px-4">
      <MealSelect id="add-meal" value={mealName} mealNames={mealNames} onChange={setMealName} />
      {chosen ? (
        <QuantityStep date={date} food={chosen} mealName={mealName} onBack={() => setChosen(null)} onAdded={onAdded} />
      ) : (
        <Tabs value={tab} onValueChange={(value) => isTab(value) && setTab(value)} className="gap-3">
          <TabsList className="w-full">
            <TabsTrigger value="search">Buscar</TabsTrigger>
            <TabsTrigger value="barcode">Código</TabsTrigger>
            <TabsTrigger value="quick">Rápido</TabsTrigger>
          </TabsList>
          <TabsContent value="search">
            <FoodSearch
              query={query}
              onQueryChange={setQuery}
              onSelect={setChosen}
              whenEmpty={
                <div className="flex flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center">
                  <p className="text-sm font-medium">Nenhum alimento encontrado</p>
                  <p className="text-sm text-muted-foreground">Digite os valores da embalagem e ele fica salvo para a próxima vez.</p>
                  {quickAddButton}
                </div>
              }
            />
          </TabsContent>
          <TabsContent value="barcode">
            <BarcodeLookup onFound={setChosen} whenNotFound={quickAddButton} />
          </TabsContent>
          <TabsContent value="quick">
            <QuickAddForm date={date} mealName={mealName} initialName={query.trim()} onAdded={onAdded} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}

type QuantityStepProps = {
  date: string
  food: Food
  mealName: string
  onBack: () => void
  onAdded: () => void
}

function QuantityStep({ date, food, mealName, onBack, onAdded }: QuantityStepProps) {
  const [amountText, setAmountText] = useState(String(food.referenceAmount.amount))
  const { run, isRunning, error } = useSubmit()
  const entry = buildNewEntry(food, parseNumber(amountText), mealName)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (entry) void run(async () => {
      await addEntry(date, entry)
      onAdded()
    })
  }

  return (
    <form onSubmit={submit} aria-label="Quantidade" className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-3">
        <p className="font-medium">{food.name}</p>
        <p className="text-xs text-muted-foreground">{formatMacros(food)}</p>
      </div>
      {error && <ErrorAlert title="Não foi possível adicionar">{error}</ErrorAlert>}
      <Field>
        <FieldLabel htmlFor="add-amount">{quantityLabel(food.referenceAmount.unit)}</FieldLabel>
        <Input
          id="add-amount"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          autoFocus
          value={amountText}
          onChange={(event) => setAmountText(event.target.value)}
        />
      </Field>
      <Button type="submit" size="lg" disabled={!entry || isRunning}>
        {isRunning && <Spinner aria-hidden />}
        Adicionar ao dia
      </Button>
      <Button type="button" variant="ghost" onClick={onBack}>
        Escolher outro alimento
      </Button>
    </form>
  )
}
