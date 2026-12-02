import { Download, LogOut, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { isThemeChoice, type ThemeChoice } from '../theme.ts'
import { THEME_LABELS, useAccountActions } from './accountActions.ts'
import { AccountErrors, DeleteAccountDialog } from './AccountShared.tsx'
import type { User } from './sessionApi.ts'

type Props = {
  user: User
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

export function ProfilePage({ user, theme, onThemeChange, signOut, deleteAccount }: Props) {
  const actions = useAccountActions(signOut, deleteAccount)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="text-2xl font-semibold tracking-tight">Perfil</h1>
      <Card className="flex-row items-center gap-4 px-5">
        <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-semibold text-accent-foreground">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{user.name}</span>
          <span className="truncate text-sm text-muted-foreground">{user.email}</span>
        </div>
      </Card>
      <Card className="gap-3 px-5">
        <span id="theme-label" className="text-sm font-medium">
          Tema
        </span>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-labelledby="theme-label"
          className="w-full"
          value={theme}
          onValueChange={(value) => isThemeChoice(value) && onThemeChange(value)}
        >
          {THEME_LABELS.map(({ value, label }) => (
            <ToggleGroupItem key={value} value={value} className="flex-1 data-[state=on]:bg-accent data-[state=on]:text-accent-foreground">
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Card>
      <div className="flex flex-col gap-3">
        <AccountErrors actions={actions} />
        <Button variant="outline" className="h-11 justify-start" disabled={actions.download.isRunning} onClick={actions.exportData}>
          {actions.download.isRunning ? <Spinner aria-hidden /> : <Download aria-hidden />}
          Exportar meus dados
        </Button>
        <Button variant="outline" className="h-11 justify-start" disabled={actions.exit.isRunning} onClick={actions.leave}>
          {actions.exit.isRunning ? <Spinner aria-hidden /> : <LogOut aria-hidden />}
          Sair
        </Button>
        <Button
          variant="ghost"
          className="h-11 justify-start text-destructive"
          disabled={actions.removal.isRunning}
          onClick={() => actions.setIsConfirmingRemoval(true)}
        >
          {actions.removal.isRunning ? <Spinner aria-hidden /> : <Trash2 aria-hidden />}
          Excluir conta
        </Button>
      </div>
      <DeleteAccountDialog actions={actions} />
    </div>
  )
}
