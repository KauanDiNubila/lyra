import { SubpageHeader } from '@/components/SubpageHeader'
import { ENTER_CLASS } from '../useDirection.ts'
import { AddForm } from './AddForm.tsx'
import { TODAY_HASH } from './dayRoutes.ts'
import { formatFullDate } from './dates.ts'

type Props = {
  date: string
  mealName: string
  mealNames: string[]
  onBack: () => void
  onAdded: () => void
}

export function AddPage({ date, mealName, mealNames, onBack, onAdded }: Props) {
  return (
    <section aria-label="Adicionar ao diário" className={`${ENTER_CLASS.next} mx-auto flex max-w-3xl flex-col gap-4`}>
      <SubpageHeader title="Adicionar ao diário" backHref={TODAY_HASH} backLabel="Voltar para o dia" onBack={onBack} />
      <p className="text-center text-sm text-muted-foreground first-letter:uppercase">{formatFullDate(date)}</p>
      <AddForm isPage date={date} initialMeal={mealName} mealNames={mealNames} onAdded={onAdded} />
    </section>
  )
}
