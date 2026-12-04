import { useState } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ISOTimeString } from './planDraft.ts'

const NO_TIME = 'none'

export function timeOptions(current: string | null): string[] {
  const slots = Array.from({ length: 96 }, (_, index) => {
    const hours = String(Math.floor(index / 4)).padStart(2, '0')
    const minutes = String((index % 4) * 15).padStart(2, '0')
    return `${hours}:${minutes}`
  })
  if (current === null || slots.includes(current)) return slots
  return [...slots, current].sort()
}

type Props = {
  id: string
  value: ISOTimeString | null
  onChange: (time: ISOTimeString | null) => void
}

export function TimeSelect({ id, value, onChange }: Props) {
  const current = value?.slice(0, 5) ?? null
  const [hasOpened, setHasOpened] = useState(false)

  return (
    <Select
      value={current ?? NO_TIME}
      onValueChange={(next) => onChange(next === NO_TIME ? null : (next as ISOTimeString))}
      onOpenChange={(open) => open && setHasOpened(true)}
    >
      <SelectTrigger id={id} className="w-24">
        <SelectValue>{current ?? '--:--'}</SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-64">
        {hasOpened && (
          <>
            <SelectItem value={NO_TIME}>--:--</SelectItem>
            {timeOptions(current).map((time) => (
              <SelectItem key={time} value={time}>
                {time}
              </SelectItem>
            ))}
          </>
        )}
      </SelectContent>
    </Select>
  )
}
