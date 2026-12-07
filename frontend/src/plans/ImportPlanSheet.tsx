import { useState, type ChangeEvent, type FormEvent } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PANEL_SHEET_CLASS } from '@/components/phoneSheet'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { usePanelSide } from '../useIsDesktop.ts'
import { useSubmit } from '../useSubmit.ts'
import { importPlan, parsePlanFile } from './planApi.ts'

type Props = {
  isOpen: boolean
  onClose: () => void
  onImported: () => void
}

export function ImportPlanSheet({ isOpen, onClose, onImported }: Props) {
  const side = usePanelSide()

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={side}
        className={cn(PANEL_SHEET_CLASS, 'data-[side=bottom]:max-h-[90dvh] data-[side=bottom]:overflow-y-auto')}
      >
        {isOpen && <ImportForm onImported={onImported} />}
      </SheetContent>
    </Sheet>
  )
}

function ImportForm({ onImported }: { onImported: () => void }) {
  const [text, setText] = useState('')
  const { run, isRunning, error } = useSubmit()

  function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) void run(async () => setText(await file.text()))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await importPlan(parsePlanFile(text))
      onImported()
    })
  }

  return (
    <form onSubmit={submit} aria-label="Importar plano" className="flex flex-col gap-4 px-4">
      <SheetHeader className="px-0 pb-0">
        <SheetTitle className="text-lg">Importar plano</SheetTitle>
        <SheetDescription>O plano entra desativado, para você revisar antes de ativar.</SheetDescription>
      </SheetHeader>
      <Field>
        <FieldLabel htmlFor="plan-file">Arquivo do plano</FieldLabel>
        <Input id="plan-file" type="file" accept="application/json,.json" onChange={readFile} />
      </Field>
      <Field>
        <FieldLabel htmlFor="plan-text">Ou cole o texto do plano</FieldLabel>
        <Textarea
          id="plan-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck={false}
          className="max-h-64 font-mono text-xs"
        />
        <FieldDescription>O mesmo formato que o botão Exportar gera.</FieldDescription>
      </Field>
      {error && <ErrorAlert title="Não foi possível importar o plano">{error}</ErrorAlert>}
      <Button type="submit" disabled={text.trim() === '' || isRunning}>
        {isRunning && <Spinner aria-hidden />}
        Importar
      </Button>
    </form>
  )
}
