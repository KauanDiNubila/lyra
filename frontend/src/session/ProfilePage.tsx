import type { ReactNode } from 'react'
import { Download, LogOut, Moon, Trash2, UserRound } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import type { ThemeChoice } from '../theme.ts'
import { useHashSubpage } from '../useHashTab.ts'
import { THEME_LABELS, useAccountActions } from './accountActions.ts'
import { AccountErrors, DeleteAccountDialog } from './AccountShared.tsx'
import { AppearancePage } from './AppearancePage.tsx'
import { EditProfilePage } from './EditProfilePage.tsx'
import { APPEARANCE_PAGE, EDIT_PAGE, profileHash } from './profileRoutes.ts'
import { SettingsGroup, SettingsLink, SettingsRow } from './SettingsList.tsx'
import type { User } from './sessionApi.ts'
import { UserAvatar } from './UserAvatar.tsx'

type Props = {
  user: User
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
  refreshUser: () => void
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

export function ProfilePage({ user, theme, onThemeChange, refreshUser, signOut, deleteAccount }: Props) {
  const subpage = useHashSubpage()
  const actions = useAccountActions(signOut, deleteAccount)

  if (subpage === EDIT_PAGE) return <Subpage><EditProfilePage user={user} refreshUser={refreshUser} /></Subpage>
  if (subpage === APPEARANCE_PAGE) return <Subpage><AppearancePage theme={theme} onThemeChange={onThemeChange} /></Subpage>

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Perfil</h1>
      <div className="flex flex-col items-center gap-2 text-center">
        <UserAvatar user={user} className="size-20 text-3xl" />
        <div className="flex flex-col">
          <span className="text-lg font-semibold">{user.name}</span>
          <span className="text-sm text-muted-foreground">{user.email}</span>
        </div>
      </div>
      <SettingsGroup>
        <SettingsLink href={profileHash(EDIT_PAGE)} icon={UserRound} label="Editar perfil" hasChevron />
      </SettingsGroup>
      <SettingsGroup title="Preferências">
        <SettingsLink
          href={profileHash(APPEARANCE_PAGE)}
          icon={Moon}
          label="Aparência"
          value={THEME_LABELS.find(({ value }) => value === theme)?.label}
          hasChevron
        />
      </SettingsGroup>
      <AccountErrors actions={actions} />
      <SettingsGroup title="Dados">
        <SettingsRow
          icon={actions.download.isRunning ? Spinner : Download}
          label="Exportar meus dados"
          disabled={actions.download.isRunning}
          onClick={actions.exportData}
        />
        <SettingsRow icon={actions.exit.isRunning ? Spinner : LogOut} label="Sair" disabled={actions.exit.isRunning} onClick={actions.leave} />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow
          icon={actions.removal.isRunning ? Spinner : Trash2}
          label="Excluir conta"
          isDanger
          disabled={actions.removal.isRunning}
          onClick={() => actions.setIsConfirmingRemoval(true)}
        />
      </SettingsGroup>
      <DeleteAccountDialog actions={actions} />
    </div>
  )
}

function Subpage({ children }: { children: ReactNode }) {
  return <div className="animate-in fade-in slide-in-from-right-4 duration-300 motion-reduce:animate-none">{children}</div>
}
