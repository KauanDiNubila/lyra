import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import type { WeightFormState } from './weightRules.ts'

const LABELS: Record<WeightFormState, string> = {
  new: 'Salvar peso',
  replacing: 'Atualizar peso',
  unchanged: 'Atualizar peso',
  queued: 'Tentar enviar',
  confirmed: 'Peso salvo',
}

type Props = {
  state: WeightFormState
  saving: boolean
  disabled: boolean
}

export function SaveWeightButton({ state, saving, disabled }: Props) {
  const confirmed = state === 'confirmed'

  return (
    <Button
      type="submit"
      size="lg"
      disabled={disabled || saving}
      className={cn((saving || confirmed) && 'disabled:opacity-100')}
    >
      <span key={LABELS[state]} className="save-label relative inline-flex items-center gap-1.5">
        {saving && !confirmed && (
          <span className="save-spinner">
            <Spinner aria-hidden />
          </span>
        )}
        {confirmed && <Check aria-hidden className="save-check" strokeWidth={3} />}
        {LABELS[state]}
      </span>
    </Button>
  )
}
