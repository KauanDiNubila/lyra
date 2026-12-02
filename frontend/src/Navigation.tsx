import { MotionConfig, motion } from 'motion/react'
import { CalendarDays, ClipboardList, Scale, UserRound, type LucideIcon } from 'lucide-react'
import { AccountMenu } from './session/AccountMenu.tsx'
import type { User } from './session/sessionApi.ts'
import type { ThemeChoice } from './theme.ts'
import type { Tab } from './useHashTab.ts'

const NAV: { tab: Tab; label: string; icon: LucideIcon; onlyOnPhone?: boolean }[] = [
  { tab: 'hoje', label: 'Hoje', icon: CalendarDays },
  { tab: 'plano', label: 'Plano', icon: ClipboardList },
  { tab: 'peso', label: 'Peso', icon: Scale },
  { tab: 'perfil', label: 'Perfil', icon: UserRound, onlyOnPhone: true },
]

const LINK =
  'relative isolate flex items-center font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-primary-foreground'
const PHONE_LINK = `${LINK} flex-1 flex-col gap-0.5 rounded-full px-4 py-2 text-xs`
const SIDEBAR_LINK = `${LINK} gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-muted`

function NavLinks({ tab, isSidebar }: { tab: Tab; isSidebar: boolean }) {
  return (
    <MotionConfig reducedMotion="user">
      {NAV.filter(({ onlyOnPhone }) => !(isSidebar && onlyOnPhone)).map(({ tab: target, label, icon: Icon }) => (
        <a key={target} href={`#${target}`} aria-current={tab === target ? 'page' : undefined} className={isSidebar ? SIDEBAR_LINK : PHONE_LINK}>
          {tab === target && (
            <motion.span
              layoutId="nav-pill"
              aria-hidden
              className="absolute inset-0 -z-10 rounded-[inherit] bg-primary"
              transition={{ type: 'spring', duration: 0.4, bounce: 0.15 }}
            />
          )}
          <Icon className="size-5" aria-hidden />
          {label}
        </a>
      ))}
    </MotionConfig>
  )
}

export function BottomNav({ tab }: { tab: Tab }) {
  return (
    <nav
      aria-label="Principal"
      className="glass fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 flex justify-around rounded-full p-1.5"
    >
      <NavLinks tab={tab} isSidebar={false} />
    </nav>
  )
}

type SidebarProps = {
  tab: Tab
  user: User
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

export function Sidebar({ tab, user, theme, onThemeChange, signOut, deleteAccount }: SidebarProps) {
  return (
    <header className="fixed inset-y-0 left-0 z-10 flex w-60 flex-col gap-8 px-3 py-6">
      <div aria-hidden className="glass absolute inset-0 -z-10 border-y-0 border-r border-l-0" />
      <span className="px-3 text-xl font-semibold tracking-tight">Lyra</span>
      <nav aria-label="Principal" className="flex flex-col gap-1">
        <NavLinks tab={tab} isSidebar />
      </nav>
      <div className="mt-auto flex min-w-0 flex-row-reverse items-center justify-end gap-3 px-1">
        <span className="truncate text-sm text-muted-foreground">{user.name}</span>
        <AccountMenu user={user} theme={theme} onThemeChange={onThemeChange} signOut={signOut} deleteAccount={deleteAccount} />
      </div>
    </header>
  )
}
