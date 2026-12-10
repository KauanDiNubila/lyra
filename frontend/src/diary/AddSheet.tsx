import { useState, type FormEvent } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { SEARCH_SHEET_CLASS } from '@/components/phoneSheet'
import { cn } from '@/lib/utils'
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
import { MeasurePicker } from '../foods/MeasurePicker.tsx'
import { defaultQuantity } from '../foods/measures.ts'
import { MeasureWeight } from '../foods/MeasureWeight.tsx'
import { useMeasuredAmount } from '../foods/useMeasuredAmount.ts'
import { useSubmit } from '../useSubmit.ts'
import { addEntry } from './diaryApi.ts'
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
        className={SEARCH_SHEET_CLASS}
      >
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
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const isSearching = !chosen && tab === 'search' && (isSearchFocused || query !== '')

  const quickAddButton = (
    <Button type="button" variant="outline" onClick={() => setTab('quick')}>
      Adicionar rápido
    </Button>
  )

  return (
    <div data-searching={isSearching} className={cn('flex flex-col gap-4', isSearching && 'min-h-0 flex-1')}>
      <SheetHeader className="pb-0">
        <SheetTitle className="text-lg">Adicionar ao diário</SheetTitle>
        <SheetDescription className={cn(isSearching && 'sr-only')}>
          Busque o alimento, leia o código de barras ou digite os valores.
        </SheetDescription>
      </SheetHeader>
      <div className={cn('flex flex-col gap-4 px-4', isSearching && 'min-h-0 flex-1')}>
        <MealSelect id="add-meal" value={mealName} mealNames={mealNames} onChange={setMealName} />
        {chosen ? (
          <QuantityStep date={date} food={chosen} mealName={mealName} onBack={() => setChosen(null)} onAdded={onAdded} />
        ) : (
          <Tabs value={tab} onValueChange={(value) => isTab(value) && setTab(value)} className={cn('gap-3', isSearching && 'min-h-0 flex-1')}>
            <TabsList className="w-full">
              <TabsTrigger value="search">Buscar</TabsTrigger>
              <TabsTrigger value="barcode">Código</TabsTrigger>
              <TabsTrigger value="quick">Rápido</TabsTrigger>
            </TabsList>
            <TabsContent
              value="search"
              className="flex min-h-0 flex-col"
              onFocus={(event) => setIsSearchFocused(event.target.matches('[type=search]'))}
              onBlur={() => setIsSearchFocused(false)}
            >
              <FoodSearch
                fillHeight={isSearching}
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
  const start = defaultQuantity(food)
  const { amount, measure, countText, typeCount, changeMeasure } = useMeasuredAmount(start.amount, start.measure)
  const { run, isRunning, error } = useSubmit()
  const entry = buildNewEntry(food, amount, mealName, measure)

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
        <FieldLabel htmlFor="add-amount">{measure ? `Quantidade (${measure.pluralName})` : quantityLabel(food.referenceAmount.unit)}</FieldLabel>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id="add-amount"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            autoFocus
            className="min-w-0 flex-1"
            value={countText}
            onFocus={(event) => event.target.select()}
            onChange={(event) => typeCount(event.target.value)}
          />
          <MeasurePicker foodId={food.id} foodName={food.name} unit={food.referenceAmount.unit} value={measure} onChange={changeMeasure} />
          <MeasureWeight amount={amount} unit={food.referenceAmount.unit} measure={measure} />
        </div>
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
