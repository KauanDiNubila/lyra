import { useRef, type ChangeEvent } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useSubmit } from '../useSubmit.ts'
import { resizeToSquareJpeg } from './pictureCrop.ts'
import { SubpageHeader } from './SettingsList.tsx'
import { removePicture, uploadPicture, type User } from './sessionApi.ts'
import { UserAvatar } from './UserAvatar.tsx'

type Props = {
  user: User
  refreshUser: () => void
}

export function EditProfilePage({ user, refreshUser }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const change = useSubmit()
  const remove = useSubmit()
  const isBusy = change.isRunning || remove.isRunning

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    void change.run(async () => {
      await uploadPicture(await resizeToSquareJpeg(file))
      refreshUser()
    })
  }

  function removeCustomPicture() {
    void remove.run(async () => {
      await removePicture()
      refreshUser()
    })
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <SubpageHeader title="Editar perfil" />
      <div className="flex flex-col items-center gap-3">
        <UserAvatar user={user} className={isBusy ? 'size-28 text-5xl opacity-60' : 'size-28 text-5xl'} />
        <div className="flex flex-col items-center gap-1">
          <Button type="button" variant="ghost" disabled={isBusy} onClick={() => fileInput.current?.click()}>
            {change.isRunning && <Spinner aria-hidden />}
            Alterar foto
          </Button>
          {user.hasCustomPicture && (
            <Button type="button" variant="ghost" className="text-muted-foreground" disabled={isBusy} onClick={removeCustomPicture}>
              {remove.isRunning && <Spinner aria-hidden />}
              Remover foto
            </Button>
          )}
        </div>
        <input ref={fileInput} type="file" accept="image/*" aria-label="Escolher foto" className="sr-only" tabIndex={-1} onChange={pick} />
        {change.error && <ErrorAlert title="Não foi possível trocar a foto">{change.error}</ErrorAlert>}
        {remove.error && <ErrorAlert title="Não foi possível remover a foto">{remove.error}</ErrorAlert>}
      </div>
      <dl className="divide-y overflow-hidden rounded-xl border bg-card text-sm">
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <dt className="text-xs text-muted-foreground">Nome</dt>
          <dd>{user.name}</dd>
        </div>
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <dt className="text-xs text-muted-foreground">E-mail</dt>
          <dd>{user.email}</dd>
        </div>
      </dl>
      <p className="px-1 text-center text-sm text-muted-foreground">
        Nome e e-mail vêm da conta do Google. Sem foto própria, o Lyra usa a foto dela.
      </p>
    </div>
  )
}
