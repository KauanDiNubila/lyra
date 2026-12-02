import { useState } from 'react'
import type { ThemeChoice } from '../theme.ts'
import { useSubmit } from '../useSubmit.ts'
import { downloadExport } from './sessionApi.ts'

export const THEME_LABELS: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
]

export function useAccountActions(signOut: () => Promise<void>, deleteAccount: () => Promise<void>) {
  const exit = useSubmit()
  const download = useSubmit()
  const removal = useSubmit()
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false)

  return {
    exit,
    download,
    removal,
    isConfirmingRemoval,
    setIsConfirmingRemoval,
    exportData: () => void download.run(downloadExport),
    leave: () => void exit.run(signOut),
    remove: () => void removal.run(deleteAccount),
  }
}

export type Actions = ReturnType<typeof useAccountActions>
