import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import type { Food } from './foodApi.ts'
import { FoodSearch } from './FoodSearch.tsx'

type Props = {
  onSelect: (food: Food) => void
  whenEmpty: ReactNode
  backLabel: string
  onBack: () => void
}

export function FoodPicker({ onSelect, whenEmpty, backLabel, onBack }: Props) {
  const [query, setQuery] = useState('')

  return (
    <div className="flex flex-col gap-2">
      <FoodSearch query={query} onQueryChange={setQuery} onSelect={onSelect} whenEmpty={whenEmpty} />
      <Button type="button" variant="ghost" onClick={onBack}>
        {backLabel}
      </Button>
    </div>
  )
}
