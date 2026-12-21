import { useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { Reveal } from '@/components/Reveal'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import type { Weight } from './weightApi.ts'
import { formatDate, formatKilograms, newestFirst } from './weightRules.ts'

const HISTORY_STEP = 7

type Props = {
  weights: Weight[]
  removing: boolean
  onRemove: (date: string) => void
}

export function WeightHistory({ weights, removing, onRemove }: Props) {
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(HISTORY_STEP)

  function changeOpen(next: boolean) {
    if (next) setCount(HISTORY_STEP)
    setOpen(next)
  }

  return (
    <Collapsible className="rounded-lg border" open={open} onOpenChange={changeOpen}>
      <h2>
        <CollapsibleTrigger className="group flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
          <span className="flex-1 font-medium">Histórico</span>
          <span className="text-sm text-muted-foreground">
            {weights.length === 1 ? '1 registro' : `${weights.length} registros`}
          </span>
          <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
      </h2>
      <CollapsibleContent forceMount>
        <Reveal open={open}>
          <ul className="divide-y border-t">
            {newestFirst(weights).slice(0, count).map((weight) => (
              <li key={weight.date} className="flex items-center gap-3 px-4 py-3">
                <div className="flex flex-1 flex-col">
                  <span className="font-medium tabular-nums">{formatKilograms(weight.kilograms)}</span>
                  <span className="text-sm text-muted-foreground">
                    {weight.change ? `${formatDate(weight.date)} · ${weight.change}` : formatDate(weight.date)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Apagar o peso de ${formatDate(weight.date)}`}
                  disabled={removing}
                  onClick={() => onRemove(weight.date)}
                >
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          {weights.length > count && (
            <Button variant="ghost" className="w-full border-t" onClick={() => setCount(count + HISTORY_STEP)}>
              Ver mais
            </Button>
          )}
        </Reveal>
      </CollapsibleContent>
    </Collapsible>
  )
}
