import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

type Props = {
  label: string
  saving: boolean
  confirmed: boolean
  disabled: boolean
}

export function SaveWeightButton({ label, saving, confirmed, disabled }: Props) {
  return (
    <Button
      type="submit"
      size="lg"
      disabled={disabled || saving || confirmed}
      className={cn((saving || confirmed) && 'disabled:opacity-100')}
    >
      <span key={label} className="save-label relative inline-flex items-center gap-1.5">
        {saving && !confirmed && (
          <span className="save-spinner">
            <Spinner aria-hidden />
          </span>
        )}
        {confirmed && <Check aria-hidden className="save-check" strokeWidth={3} />}
        {label}
      </span>
    </Button>
  )
}
