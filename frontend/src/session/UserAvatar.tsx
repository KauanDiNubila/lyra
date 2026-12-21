import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { User } from './sessionApi.ts'

export function UserAvatar({ user, className }: { user: User; className?: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (user.pictureUrl && user.pictureUrl !== failedUrl) {
    return (
      <img
        src={user.pictureUrl}
        alt=""
        crossOrigin="anonymous"
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(user.pictureUrl)}
        className={cn('shrink-0 rounded-full object-cover', className)}
      />
    )
  }

  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground', className)}>
      {user.name.charAt(0).toUpperCase()}
    </span>
  )
}
