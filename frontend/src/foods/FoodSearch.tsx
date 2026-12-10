import { useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import type { Food } from './foodApi.ts'
import { formatMacros } from './formatNutrients.ts'
import { CATALOG_CREDIT, OPEN_FOOD_FACTS_CREDIT, TACO_CREDIT } from './sourceCredits.ts'
import { MIN_QUERY_LENGTH, useFoodSearch } from './useFoodSearch.ts'

const SOURCE_LABELS: Record<Food['source'], string | null> = {
  TACO: null,
  CUSTOM: 'Meu',
  OPEN_FOOD_FACTS: 'Embalado',
  CATALOG: 'Marca',
}

const NO_FOODS: Food[] = []

type Props = {
  query: string
  onQueryChange: (query: string) => void
  onSelect: (food: Food) => void
  whenEmpty: ReactNode
  fillHeight?: boolean
}

export function FoodSearch({ query, onQueryChange, onSelect, whenEmpty, fillHeight = false }: Props) {
  const { search, reload } = useFoodSearch(query)
  const isLoading = search.status === 'loading'
  const [lastFoods, setLastFoods] = useState(NO_FOODS)
  const foods = search.status === 'success' ? search.data : isLoading ? lastFoods : NO_FOODS
  if (foods !== lastFoods) setLastFoods(foods)

  return (
    <div className={cn('flex flex-col gap-3', fillHeight && 'min-h-0 flex-1')}>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          aria-label="Buscar alimento"
          type="search"
          placeholder="Ex.: arroz cozido"
          className="pr-9 pl-9"
          autoFocus
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        {isLoading && (
          <Spinner className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-label="Buscando alimentos" />
        )}
      </div>
      {search.status === 'idle' && (
        <p className="text-sm text-muted-foreground">Digite pelo menos {MIN_QUERY_LENGTH} letras para buscar.</p>
      )}
      {search.status === 'error' && (
        <div className="flex flex-col gap-2">
          <ErrorAlert title="Não foi possível buscar">{search.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}
      {search.status === 'success' && foods.length === 0 && whenEmpty}
      {foods.length > 0 && (
        <ul aria-label="Resultados" className={cn('flex flex-col divide-y overflow-y-auto rounded-xl border bg-card', fillHeight ? 'min-h-0' : 'max-h-72')}>
          {foods.map((food) => (
            <li key={food.id}>
              <button
                type="button"
                onClick={() => onSelect(food)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{food.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{formatMacros(food)}</span>
                </span>
                {SOURCE_LABELS[food.source] && <Badge variant="outline">{SOURCE_LABELS[food.source]}</Badge>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {foods.some((food) => food.source === 'TACO') && <p className="text-xs text-muted-foreground">{TACO_CREDIT}</p>}
      {foods.some((food) => food.source === 'OPEN_FOOD_FACTS') && (
        <p className="text-xs text-muted-foreground">{OPEN_FOOD_FACTS_CREDIT}</p>
      )}
      {foods.some((food) => food.source === 'CATALOG') && <p className="text-xs text-muted-foreground">{CATALOG_CREDIT}</p>}
    </div>
  )
}
