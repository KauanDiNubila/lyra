import { useState } from 'react'
import { Copy, Download, Plus, Upload } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useSubmit } from '../useSubmit.ts'
import { ImportPlanSheet } from './ImportPlanSheet.tsx'
import { activatePlan, deletePlan, downloadPlanFile, fetchPlans, type PlanSummary } from './planApi.ts'
import type { PlanTarget } from './planDraft.ts'
import { PlanEditor } from './PlanEditor.tsx'

export function PlansPage() {
  const { resource: plans, reload } = useAsyncResource('plans', fetchPlans)
  const [editing, setEditing] = useState<PlanTarget>({ kind: 'new' })
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const action = useSubmit()
  const download = useSubmit()

  function run(change: () => Promise<unknown>) {
    void action.run(async () => {
      await change()
      reload()
    })
  }

  function edit(target: PlanTarget) {
    setEditing(target)
    setIsEditorOpen(true)
  }

  function showSaved() {
    setIsEditorOpen(false)
    reload()
  }

  function showImported() {
    setIsImportOpen(false)
    reload()
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex-1 basis-60">
          <h1 className="text-2xl font-semibold tracking-tight">Plano</h1>
          <p className="text-sm text-muted-foreground">O plano ativo preenche o seu diário todo dia.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsImportOpen(true)}>
            <Upload aria-hidden />
            Importar
          </Button>
          <Button onClick={() => edit({ kind: 'new' })}>
            <Plus aria-hidden />
            Novo plano
          </Button>
        </div>
      </div>
      {action.error && <ErrorAlert title="Não foi possível mudar o plano">{action.error}</ErrorAlert>}
      {download.error && <ErrorAlert title="Não foi possível exportar o plano">{download.error}</ErrorAlert>}
      {plans.status === 'loading' && <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando os planos" />}
      {plans.status === 'error' && (
        <div className="flex flex-col gap-3">
          <ErrorAlert title="Não foi possível carregar os planos">{plans.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}
      {plans.status === 'success' && plans.data.length === 0 && (
        <Empty className="rounded-xl border bg-card">
          <EmptyHeader>
            <EmptyTitle>Nenhum plano ainda</EmptyTitle>
            <EmptyDescription>Cadastre o plano da sua nutricionista: as metas do dia e o que comer em cada refeição.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => edit({ kind: 'new' })}>Criar meu plano</Button>
          </EmptyContent>
        </Empty>
      )}
      {plans.status === 'success' &&
        [...plans.data]
          .sort((a, b) => Number(b.active) - Number(a.active))
          .map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              isBusy={action.isRunning}
              onEdit={() => edit({ kind: 'existing', planId: plan.id })}
              onDuplicate={() => edit({ kind: 'copy', planId: plan.id })}
              isDownloading={download.isRunning}
              onExport={() => void download.run(() => downloadPlanFile(plan))}
              onActivate={() => run(() => activatePlan(plan.id))}
              onDelete={() => run(() => deletePlan(plan.id))}
            />
          ))}
      <PlanEditor target={editing} isOpen={isEditorOpen} onClose={() => setIsEditorOpen(false)} onSaved={showSaved} />
      <ImportPlanSheet isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} onImported={showImported} />
    </div>
  )
}

type PlanCardProps = {
  plan: PlanSummary
  isBusy: boolean
  onEdit: () => void
  onDuplicate: () => void
  isDownloading: boolean
  onExport: () => void
  onActivate: () => void
  onDelete: () => void
}

function PlanCard({ plan, isBusy, onEdit, onDuplicate, isDownloading, onExport, onActivate, onDelete }: PlanCardProps) {
  return (
    <Card className="gap-4 px-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="truncate text-base font-semibold">{plan.name}</h2>
        {plan.active && <Badge>Ativo</Badge>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onEdit}>
          Editar
        </Button>
        <Button variant="outline" aria-label={`Duplicar ${plan.name}`} onClick={onDuplicate}>
          <Copy aria-hidden />
          Duplicar
        </Button>
        <Button variant="outline" aria-label={`Exportar ${plan.name}`} disabled={isDownloading} onClick={onExport}>
          <Download aria-hidden />
          Exportar
        </Button>
        {!plan.active && (
          <Button disabled={isBusy} onClick={onActivate}>
            Ativar
          </Button>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="ml-auto text-destructive" disabled={isBusy}>
              Excluir
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir {plan.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                {plan.active
                  ? 'Este é o plano ativo. Sem ele, os próximos dias não serão preenchidos e as metas somem de todos os dias até você ativar outro plano. Os dias já registrados não mudam.'
                  : 'O plano sai da lista. Os dias já registrados não mudam.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={onDelete}>
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Card>
  )
}
