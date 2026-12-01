import { useState } from 'react'

type Props = {
  value: number
  text: string
  className?: string
}

const ROLL_IN = {
  up: 'slide-in-from-bottom-[70%]',
  down: 'slide-in-from-top-[70%]',
}

function keysOf(text: string): string[] {
  return text.split('').map((character, index) => `${text.length - index}:${character}`)
}

export function RollingNumber({ value, text, className }: Props) {
  const [last, setLast] = useState({ value, text, previousText: text, direction: 'up' as 'up' | 'down' })

  if (value !== last.value || text !== last.text) {
    setLast({ value, text, previousText: last.text, direction: value >= last.value ? 'up' : 'down' })
  }

  const previousKeys = keysOf(last.previousText)

  return (
    <span className={`inline-flex overflow-hidden tabular-nums ${className ?? ''}`}>
      <span className="sr-only">{text}</span>
      {keysOf(text).map((key) => (
        <span
          key={key}
          aria-hidden
          className={`inline-block whitespace-pre ${previousKeys.includes(key) ? '' : `animate-in fade-in duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none ${ROLL_IN[last.direction]}`}`}
        >
          {key.slice(key.indexOf(':') + 1)}
        </span>
      ))}
    </span>
  )
}
