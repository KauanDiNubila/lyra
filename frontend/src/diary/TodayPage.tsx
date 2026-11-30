import { useState } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { DateStrip } from './DateStrip.tsx'
import { DaySummary } from './DaySummary.tsx'
import { formatFullDate, todayIso } from './dates.ts'
import type { DiaryEntry } from './diaryApi.ts'
import { MealCard } from './MealCard.tsx'
import { EntrySheet } from './EntrySheet.tsx'
import { useDiaryDay, type LoadedDay } from './useDiaryDay.ts'

export function TodayPage() {
  const [date, setDate] = useState<string>(() => todayIso())
  const [selected, setSelected] = useState<DiaryEntry | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const { day, reload, fill } = useDiaryDay(date)
  const isToday = date === todayIso()
  const mealNames = day.status === 'success' ? day.data.day.meals.map((meal) => meal.name) : []

  function edit(entry: DiaryEntry) {
    setSelected(entry)
    setIsEditing(true)
  }

  function showChanged() {
    setIsEditing(false)
    reload()
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{isToday ? 'Hoje' : 'Diário'}</h1>
          <p className="text-sm text-muted-foreground first-letter:uppercase">{formatFullDate(date)}</p>
        </div>
        {!isToday && (
          <Button variant="outline" onClick={() => setDate(todayIso())}>
            Voltar para hoje
          </Button>
        )}
      </div>
      <DateStrip date={date} onChange={setDate} />
      {day.status === 'loading' && (
        <div className="flex justify-center py-10">
          <Spinner className="size-6 text-muted-foreground" aria-label="Carregando o dia" />
        </div>
      )}
      {day.status === 'error' && (
        <div className="flex flex-col gap-3">
          <ErrorAlert title="Não foi possível carregar o dia">{day.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}
      {day.status === 'success' && <DayContent loaded={day.data} onFill={fill} onSelect={edit} />}
      <EntrySheet
        entry={selected}
        isOpen={isEditing}
        mealNames={mealNames}
        onClose={() => setIsEditing(false)}
        onChanged={showChanged}
      />
    </div>
  )
}

type DayContentProps = {
  loaded: LoadedDay
  onFill: () => void
  onSelect: (entry: DiaryEntry) => void
}

function DayContent({ loaded, onFill, onSelect }: DayContentProps) {
  const { day, hasNoPlan, fillFailure } = loaded

  if (day.meals.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        {fillFailure && <ErrorAlert title="Não foi possível preencher o dia">{fillFailure}</ErrorAlert>}
        <Empty className="rounded-xl border bg-card">
          <EmptyHeader>
            <EmptyTitle>{hasNoPlan ? 'Nenhum plano ativo' : 'Nada registrado neste dia'}</EmptyTitle>
            <EmptyDescription>
              {hasNoPlan
                ? 'Ative um plano para o diário abrir preenchido com as suas refeições.'
                : 'Preencha com o plano e registre só o que mudar.'}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {hasNoPlan ? (
              <Button asChild>
                <a href="#plano">Ir para o plano</a>
              </Button>
            ) : (
              <Button onClick={onFill}>Preencher com o plano</Button>
            )}
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  return (
    <>
      <DaySummary day={day} />
      {day.meals.map((meal) => (
        <MealCard key={meal.name} meal={meal} onSelect={onSelect} />
      ))}
    </>
  )
}
