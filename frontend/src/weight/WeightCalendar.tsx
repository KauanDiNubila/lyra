import { useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Reveal } from '@/components/Reveal'
import { cn } from '@/lib/utils'
import { formatDayOfMonth, formatMonth, formatWeekday, monthBounds, shiftDay, todayIso, toDate } from '../diary/dates.ts'
import type { Weight } from './weightApi.ts'
import { changeBetween, oldestBaselineFor, weeksOfMonth } from './weightCalendar.ts'
import { formatChange, formatKilograms, formatDecimals } from './weightRules.ts'

const COLUMNS = 'grid grid-cols-[repeat(7,minmax(0,1fr))_2.25rem] gap-0.5'
const DAYS = 'grid grid-cols-7 gap-0.5'
const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' })

export function WeightCalendar({ weights }: { weights: Weight[] }) {
  const today = todayIso()
  const currentMonth = toDate(monthBounds(toDate(today)).first)
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(currentMonth)
  const { first, last } = monthBounds(month)
  const lastDays = [-6, -5, -4, -3, -2, -1, 0].map((offset) => shiftDay(today, offset))
  const weeks = weeksOfMonth(month).filter((week) => week[0] <= today)
  const change = open ? changeBetween(weights, first, last) : changeBetween(weights, lastDays[0], today)
  const byDate = new Map(weights.map((weight) => [weight.date, weight.kilograms]))
  const latest = weights.at(-1)
  const isCurrentMonth = first === monthBounds(currentMonth).first

  function toggle() {
    setOpen(!open)
    setMonth(currentMonth)
  }

  function shiftMonth(months: number) {
    setMonth(new Date(month.getFullYear(), month.getMonth() + months, 1))
  }

  return (
    <Card className="gap-2 px-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1">
        {latest && <p className="text-3xl font-semibold tracking-tight whitespace-nowrap">{formatKilograms(latest.kilograms)}</p>}
        {change !== null && (
          <p className="text-sm whitespace-nowrap">
            {formatChange(change)} kg {open ? `em ${monthName.format(month)}` : 'nos últimos 7 dias'}
          </p>
        )}
      </div>
      {open && (
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" aria-label="Mês anterior" onClick={() => shiftMonth(-1)}>
            <ChevronLeft aria-hidden />
          </Button>
          <h2 className="text-sm font-medium">{formatMonth(month)}</h2>
          <Button variant="ghost" size="icon" aria-label="Próximo mês" disabled={isCurrentMonth} onClick={() => shiftMonth(1)}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
      )}
      <Reveal open={!open}>
        <div role="table" aria-label="Últimos 7 dias" className="text-center tabular-nums">
          <div role="row" className={cn(DAYS, 'pb-1 text-xs text-muted-foreground')}>
            {lastDays.map((date) => (
              <span role="columnheader" key={date}>{formatWeekday(date)}</span>
            ))}
          </div>
          <div role="row" className={DAYS}>
            {lastDays.map((date) => (
              <DayCell key={date} date={date} today={today} kilograms={byDate.get(date)} />
            ))}
          </div>
        </div>
      </Reveal>
      <Reveal open={open}>
        <div role="table" aria-label="Calendário do mês" className="text-center tabular-nums">
          <div role="row" className={cn(COLUMNS, 'pb-1 text-xs text-muted-foreground')}>
            {WEEKDAYS.map((weekday, index) => (
              <span role="columnheader" key={index}>{weekday}</span>
            ))}
            <span role="columnheader" className="text-right">Sem.</span>
          </div>
          {weeks.map((week) => {
            const from = week[0] < first ? first : week[0]
            const to = week[6] > last ? last : week[6]
            const weekChange = changeBetween(weights, from, to, oldestBaselineFor(first))
            return (
              <div role="row" key={week[0]} className={cn(COLUMNS, 'pb-0.5')}>
                {week.map((date) => (
                  <DayCell key={date} date={date} today={today} kilograms={byDate.get(date)} dimmed={date < first || date > last} />
                ))}
                <span role="cell" className="self-center text-right text-[0.6875rem] font-medium">
                  {weekChange === null ? '' : formatChange(weekChange)}
                </span>
              </div>
            )
          })}
        </div>
      </Reveal>
      <Button variant="ghost" size="sm" aria-expanded={open} onClick={toggle}>
        {open ? 'Ver só os últimos 7 dias' : 'Ver o mês'}
        <ChevronDown aria-hidden className={cn('transition-transform', open && 'rotate-180')} />
      </Button>
    </Card>
  )
}

type DayCellProps = {
  date: string
  today: string
  kilograms: number | undefined
  dimmed?: boolean
}

function DayCell({ date, today, kilograms, dimmed = false }: DayCellProps) {
  return (
    <div
      role="cell"
      aria-current={date === today ? 'date' : undefined}
      className={cn(
        'flex h-9 flex-col justify-center rounded-md border leading-tight',
        date === today && 'border-foreground',
        dimmed && 'opacity-50',
      )}
    >
      <span className="text-[0.625rem] text-muted-foreground">{formatDayOfMonth(date)}</span>
      <span className="text-[0.6875rem] font-medium">{kilograms === undefined ? '·' : formatDecimals(kilograms)}</span>
    </div>
  )
}
