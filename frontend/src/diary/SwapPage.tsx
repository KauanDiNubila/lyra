import { useState } from 'react'
import { SubpageHeader } from '@/components/SubpageHeader'
import type { Food } from '../foods/foodApi.ts'
import { FoodSearch } from '../foods/FoodSearch.tsx'
import { ENTER_CLASS } from '../useDirection.ts'
import { TODAY_HASH } from './dayRoutes.ts'
import { NoSwapFood } from './NoSwapFood.tsx'

type Props = {
  foodName: string
  onBack: () => void
  onSelect: (food: Food) => void
}

export function SwapPage({ foodName, onBack, onSelect }: Props) {
  const [query, setQuery] = useState('')

  return (
    <section aria-label="Trocar alimento" className={`${ENTER_CLASS.next} mx-auto flex max-w-3xl flex-col gap-4`}>
      <SubpageHeader title="Trocar alimento" backHref={TODAY_HASH} backLabel={`Voltar para ${foodName}`} onBack={onBack} />
      <p className="text-center text-sm text-muted-foreground">No lugar de {foodName}</p>
      <FoodSearch uncapped query={query} onQueryChange={setQuery} onSelect={onSelect} whenEmpty={<NoSwapFood />} />
    </section>
  )
}
