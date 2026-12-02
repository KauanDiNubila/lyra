import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { AddSheet } from './AddSheet.tsx'
import { CalendarSheet } from './CalendarSheet.tsx'
import { DateStrip } from './DateStrip.tsx'
import { DayCalendar } from './DayCalendar.tsx'
import { DayPanel } from './DayPanel.tsx'
import { DaySummary } from './DaySummary.tsx'
import { formatFullDate, shiftDay, todayIso } from './dates.ts'
import { changeEntry, markMealEaten, type DiaryEntry } from './diaryApi.ts'
import { MealCard, type Marking } from './MealCard.tsx'
import { mealForHour } from './meals.ts'
import { EntrySheet } from './EntrySheet.tsx'
import { useDiaryDay, type LoadedDay } from './useDiaryDay.ts'
import { useShownDay } from './useShownDay.ts'
import { useIsWide } from '../useIsDesktop.ts'
import { useSubmit } from '../useSubmit.ts'

export function TodayPage() {
  const [date, setDate] = useState<string>(() => todayIso())
  const [selected, setSelected] = useState<DiaryEntry | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [addingTo, setAddingTo] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [isPickingDay, setIsPickingDay] = useState(false)
  const { day, reload, fill } = useDiaryDay(date)
  const marking = useSubmit()
  const isWide = useIsWide()
  const isToday = date === todayIso()
  const isLoading = day.status === 'loading'
  const mealNames = day.status === 'success' ? day.data.day.meals.map((meal) => meal.name) : []

  const visible = useShownDay(day)
  const statusOfDate = visible?.loaded.day.date === date ? visible.loaded.day.status : null

  function edit(entry: DiaryEntry) {
    setSelected(entry)
    setIsEditing(true)
  }

  function showChanged() {
    setIsEditing(false)
    reload()
  }

  function add(mealName: string) {
    setAddingTo(mealName)
    setIsAdding(true)
  }

  function showAdded() {
    setIsAdding(false)
    reload()
  }

  function addNow() {
    add(mealForHour(new Date().getHours()))
  }

  function markAndReload(action: () => Promise<unknown>) {
    void marking.run(action).then(reload)
  }

  const markingActions: Marking = {
    isBusy: marking.isRunning,
    onMeal: (mealName, eaten) => markAndReload(() => markMealEaten(date, mealName, eaten)),
    onEntry: (entry, eaten) => markAndReload(() => changeEntry(entry.id, { eaten })),
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 pb-16 md:pb-6 lg:max-w-6xl">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{isToday ? 'Hoje' : 'Diário'}</h1>
          <p className="text-sm text-muted-foreground first-letter:uppercase">{formatFullDate(date)}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" className="hidden lg:inline-flex" onClick={() => setDate(shiftDay(date, -1))}>
            <ChevronLeft aria-hidden />
            <span className="sr-only">Dia anterior</span>
          </Button>
          <Button variant="outline" size="icon" className="hidden lg:inline-flex" onClick={() => setDate(shiftDay(date, 1))}>
            <ChevronRight aria-hidden />
            <span className="sr-only">Próximo dia</span>
          </Button>
          {!isWide && (
            <Button variant="outline" size="icon" onClick={() => setIsPickingDay(true)}>
              <CalendarDays aria-hidden />
              <span className="sr-only">Abrir o calendário</span>
            </Button>
          )}
          {!isToday && (
            <Button variant="outline" onClick={() => setDate(todayIso())}>
              Voltar para hoje
            </Button>
          )}
          <Button className="hidden bg-accent text-accent-foreground hover:bg-accent/90 md:inline-flex" onClick={addNow}>
            <Plus aria-hidden />
            Adicionar
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="flex flex-col gap-5">
          {!isWide && <DateStrip date={date} statusOfDate={statusOfDate} onChange={setDate} />}
          {isLoading && visible === null && (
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
          {marking.error && <ErrorAlert title="Não foi possível marcar">{marking.error}</ErrorAlert>}
          {visible && (
            <div
              key={visible.revealKey}
              aria-busy={isLoading}
              inert={isLoading}
              className={`flex flex-col gap-4 transition-opacity animate-in fade-in duration-300 aria-busy:opacity-60 motion-reduce:animate-none ${SLIDE_IN[visible.direction]}`}
            >
              <DayContent
                loaded={visible.loaded}
                isWide={isWide}
                onFill={fill}
                onSelect={edit}
                onAdd={add}
                onAddNow={addNow}
                marking={markingActions}
              />
            </div>
          )}
        </div>
        {isWide && (
          <aside aria-busy={isLoading} className="sticky top-6 flex flex-col gap-4 transition-opacity aria-busy:opacity-60">
            <DayCalendar date={date} statusOfDate={statusOfDate} onChange={setDate} />
            {visible && visible.loaded.day.meals.length > 0 && <DayPanel day={visible.loaded.day} />}
          </aside>
        )}
      </div>
      <Button
        size="icon-lg"
        className="fixed right-4 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.75rem)] z-10 size-14 rounded-full bg-accent text-accent-foreground shadow-lg hover:bg-accent/90 md:hidden"
        onClick={addNow}
      >
        <Plus className="size-6" aria-hidden />
        <span className="sr-only">Adicionar alimento</span>
      </Button>
      <CalendarSheet
        date={date}
        statusOfDate={statusOfDate}
        isOpen={isPickingDay}
        onClose={() => setIsPickingDay(false)}
        onChange={setDate}
      />
      <EntrySheet
        entry={selected}
        isOpen={isEditing}
        mealNames={mealNames}
        onClose={() => setIsEditing(false)}
        onChanged={showChanged}
      />
      <AddSheet
        date={date}
        mealName={addingTo}
        isOpen={isAdding}
        mealNames={mealNames}
        onClose={() => setIsAdding(false)}
        onAdded={showAdded}
      />
    </div>
  )
}

type DayContentProps = {
  loaded: LoadedDay
  isWide: boolean
  onFill: () => void
  onSelect: (entry: DiaryEntry) => void
  onAdd: (mealName: string) => void
  onAddNow: () => void
  marking: Marking
}

const SLIDE_IN = {
  previous: 'slide-in-from-left-4',
  next: 'slide-in-from-right-4',
}

function DayContent({ loaded, isWide, onFill, onSelect, onAdd, onAddNow, marking }: DayContentProps) {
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
            <div className="flex flex-wrap justify-center gap-2">
              {hasNoPlan ? (
                <Button asChild>
                  <a href="#plano">Ir para o plano</a>
                </Button>
              ) : (
                <Button onClick={onFill}>Preencher com o plano</Button>
              )}
              <Button variant="outline" onClick={onAddNow}>
                Adicionar alimento
              </Button>
            </div>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  return (
    <>
      {!isWide && <DaySummary day={day} />}
      {day.meals.map((meal) => (
        <MealCard
          key={meal.name}
          meal={meal}
          onSelect={onSelect}
          onAdd={() => onAdd(meal.name)}
          marking={marking}
        />
      ))}
    </>
  )
}
