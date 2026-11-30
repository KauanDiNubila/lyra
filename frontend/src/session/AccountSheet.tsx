import { Download, LogOut, Trash2 } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { useSubmit } from '../useSubmit.ts'
import { downloadExport, type User } from './sessionApi.ts'

type Props = {
  user: User
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

export function AccountSheet({ user, signOut, deleteAccount }: Props) {
  const exit = useSubmit()
  const download = useSubmit()
  const removal = useSubmit()

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="size-11 rounded-full bg-accent text-accent-foreground md:size-9">
          <span aria-hidden className="text-sm font-semibold">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <span className="sr-only">Conta</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="glass gap-6 border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)]">
        <SheetHeader>
          <SheetTitle className="text-lg">{user.name}</SheetTitle>
          <SheetDescription>{user.email}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 px-4">
          {exit.error && <ErrorAlert title="Não foi possível sair">{exit.error}</ErrorAlert>}
          {download.error && <ErrorAlert title="Não foi possível exportar">{download.error}</ErrorAlert>}
          {removal.error && <ErrorAlert title="Não foi possível excluir a conta">{removal.error}</ErrorAlert>}
          <Button variant="outline" className="h-11 justify-start" disabled={download.isRunning} onClick={() => void download.run(downloadExport)}>
            {download.isRunning ? <Spinner aria-hidden /> : <Download aria-hidden />}
            Exportar meus dados
          </Button>
          <Button variant="outline" className="h-11 justify-start" disabled={exit.isRunning} onClick={() => void exit.run(signOut)}>
            {exit.isRunning ? <Spinner aria-hidden /> : <LogOut aria-hidden />}
            Sair
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="h-11 justify-start text-destructive" disabled={removal.isRunning}>
                {removal.isRunning ? <Spinner aria-hidden /> : <Trash2 aria-hidden />}
                Excluir conta
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir a conta?</AlertDialogTitle>
                <AlertDialogDescription>
                  Seus planos, diário, alimentos e pesos serão apagados para sempre. Exporte antes se quiser guardar.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => void removal.run(deleteAccount)}>
                  Excluir para sempre
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SheetContent>
    </Sheet>
  )
}
