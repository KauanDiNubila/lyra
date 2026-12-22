import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

type Props = {
  replacing: boolean
  saving: boolean
  confirmed: boolean
  animated: boolean
  disabled: boolean
}

export function SaveWeightButton({ replacing, saving, confirmed, animated, disabled }: Props) {
  const saveLabel = replacing ? 'Atualizar peso' : 'Salvar peso'
  const label = confirmed ? 'Peso salvo' : saveLabel

  return (
    <Button
      type="submit"
      size="lg"
      disabled={disabled || saving || confirmed}
      className={cn(confirmed && 'save-confirmed disabled:opacity-100')}
    >
      {saving && <Spinner aria-hidden />}
      <span key={label} className={cn('inline-flex items-center gap-1.5', animated && 'save-label')}>
        {confirmed && <Check aria-hidden className="save-check" strokeWidth={3} />}
        {label}
      </span>
    </Button>
  )
}
