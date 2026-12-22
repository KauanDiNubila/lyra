import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

type Props = {
  replacing: boolean
  saving: boolean
  confirmed: boolean
  disabled: boolean
}

export function SaveWeightButton({ replacing, saving, confirmed, disabled }: Props) {
  const saveLabel = replacing ? 'Atualizar peso' : 'Salvar peso'
  const label = confirmed ? 'Peso salvo' : saveLabel

  return (
    <Button
      type="submit"
      size="lg"
      disabled={disabled || saving || confirmed}
      className={cn(confirmed && 'disabled:opacity-100')}
    >
      {saving && <Spinner aria-hidden />}
      <span className="inline-flex items-center gap-1.5">
        {confirmed && <Check aria-hidden strokeWidth={3} />}
        {label}
      </span>
    </Button>
  )
}
