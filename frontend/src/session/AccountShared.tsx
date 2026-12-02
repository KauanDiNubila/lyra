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
} from '@/components/ui/alert-dialog'
import type { Actions } from './accountActions.ts'

export function DeleteAccountDialog({ actions }: { actions: Actions }) {
  return (
    <AlertDialog open={actions.isConfirmingRemoval} onOpenChange={actions.setIsConfirmingRemoval}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir a conta?</AlertDialogTitle>
          <AlertDialogDescription>
            Seus planos, diário, alimentos e pesos serão apagados para sempre. Exporte antes se quiser guardar.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={actions.remove}>
            Excluir para sempre
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function AccountErrors({ actions }: { actions: Actions }) {
  return (
    <>
      {actions.exit.error && <ErrorAlert title="Não foi possível sair">{actions.exit.error}</ErrorAlert>}
      {actions.download.error && <ErrorAlert title="Não foi possível exportar">{actions.download.error}</ErrorAlert>}
      {actions.removal.error && <ErrorAlert title="Não foi possível excluir a conta">{actions.removal.error}</ErrorAlert>}
    </>
  )
}
