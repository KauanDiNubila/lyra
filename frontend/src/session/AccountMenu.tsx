import type { ComponentProps } from 'react'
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
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Spinner } from '@/components/ui/spinner'
import { isThemeChoice, type ThemeChoice } from '../theme.ts'
import { THEME_LABELS, useAccountActions, type Actions } from './accountActions.ts'
import type { User } from './sessionApi.ts'

type Props = {
  user: User
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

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

export function AccountMenu(props: Props) {
  const actions = useAccountActions(props.signOut, props.deleteAccount)

  return (
    <>
      <AccountDropdown {...props} actions={actions} />
      <DeleteAccountDialog actions={actions} />
    </>
  )
}

function AvatarButton({ user, className, ...props }: ComponentProps<typeof Button> & { user: User }) {
  return (
    <Button {...props} variant="ghost" size="icon-lg" className={cn('rounded-full bg-accent text-accent-foreground', className)}>
      <span aria-hidden className="text-sm font-semibold">
        {user.name.charAt(0).toUpperCase()}
      </span>
      <span className="sr-only">Conta</span>
    </Button>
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

function AccountDropdown({ user, theme, onThemeChange, actions }: Props & { actions: Actions }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <AvatarButton user={user} />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="glass w-64 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)]">
        <DropdownMenuLabel className="flex flex-col">
          <span className="truncate">{user.name}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Tema</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => isThemeChoice(value) && onThemeChange(value)}>
          {THEME_LABELS.map(({ value, label }) => (
            <DropdownMenuRadioItem key={value} value={value} onSelect={(event) => event.preventDefault()}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <div className="flex flex-col gap-2 empty:hidden">
          <AccountErrors actions={actions} />
        </div>
        <DropdownMenuItem
          disabled={actions.download.isRunning}
          onSelect={(event) => {
            event.preventDefault()
            actions.exportData()
          }}
        >
          {actions.download.isRunning ? <Spinner aria-hidden /> : <Download aria-hidden />}
          Exportar meus dados
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={actions.exit.isRunning}
          onSelect={(event) => {
            event.preventDefault()
            actions.leave()
          }}
        >
          {actions.exit.isRunning ? <Spinner aria-hidden /> : <LogOut aria-hidden />}
          Sair
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={actions.removal.isRunning} onSelect={() => actions.setIsConfirmingRemoval(true)}>
          {actions.removal.isRunning ? <Spinner aria-hidden /> : <Trash2 aria-hidden />}
          Excluir conta
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
