import { MotionConfig, motion } from 'motion/react'
import { CalendarIcon, PlanIcon, ProfileIcon, SummaryIcon, WeightIcon } from './NavIcons.tsx'
import { AccountMenu } from './session/AccountMenu.tsx'
import type { User } from './session/sessionApi.ts'
import type { ThemeChoice } from './theme.ts'
import type { Tab } from './useHashTab.ts'

const NAV: { tab: Tab; label: string; icon: typeof PlanIcon; onlyOnPhone?: boolean }[] = [
  { tab: 'hoje', label: 'Hoje', icon: CalendarIcon },
  { tab: 'resumo', label: 'Resumo', icon: SummaryIcon },
  { tab: 'plano', label: 'Plano', icon: PlanIcon },
  { tab: 'peso', label: 'Peso', icon: WeightIcon },
  { tab: 'perfil', label: 'Perfil', icon: ProfileIcon, onlyOnPhone: true },
]

const LINK =
  'relative isolate flex items-center font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-(--glass-pill-foreground)'
const PHONE_LINK = `${LINK} min-w-0 flex-1 flex-col gap-0.5 rounded-full px-1 py-2 text-xs`
const SIDEBAR_LINK = `${LINK} gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-muted`

function NavLinks({ tab, isSidebar }: { tab: Tab; isSidebar: boolean }) {
  return (
    <MotionConfig reducedMotion="user">
      {NAV.filter(({ onlyOnPhone }) => !(isSidebar && onlyOnPhone)).map(({ tab: target, label, icon: Icon }) => (
        <motion.a
          key={target}
          href={`#${target}`}
          aria-current={tab === target ? 'page' : undefined}
          className={isSidebar ? SIDEBAR_LINK : PHONE_LINK}
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', duration: 0.3, bounce: 0.4 }}
        >
          {tab === target && (
            <motion.span
              layoutId="nav-pill"
              aria-hidden
              className="glass-raised absolute inset-0 -z-10 rounded-[inherit] bg-(--glass-pill)"
              transition={{ type: 'spring', duration: 0.4, bounce: 0.15 }}
            />
          )}
          <motion.span
            className="flex"
            key={tab === target ? 'active' : 'idle'}
            initial={tab === target ? { scale: 0.7 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', duration: 0.35, bounce: 0.5 }}
          >
            <Icon className="size-5" weight={tab === target ? 'fill' : 'regular'} aria-hidden />
          </motion.span>
          {label}
        </motion.a>
      ))}
    </MotionConfig>
  )
}

export function BottomNav({ tab }: { tab: Tab }) {
  return (
    <nav
      aria-label="Principal"
      className="glass glass-bar glass-raised fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 flex justify-around rounded-full p-1.5"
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
