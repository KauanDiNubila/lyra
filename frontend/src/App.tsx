import { MotionConfig, motion } from 'motion/react'
import { CalendarDays, ClipboardList, Scale, UserRound, type LucideIcon } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { TodayPage } from './diary/TodayPage.tsx'
import { PlansPage } from './plans/PlansPage.tsx'
import { AccountMenu } from './session/AccountMenu.tsx'
import { LoginPage } from './session/LoginPage.tsx'
import { ProfilePage } from './session/ProfilePage.tsx'
import { useSession } from './session/useSession.ts'
import { useTheme } from './theme.ts'
import { useIsDesktop } from './useIsDesktop.ts'
import { useHashTab, useTabDirection, type Tab, type TabDirection } from './useHashTab.ts'
import { WeightPage } from './weight/WeightPage.tsx'

const NAV: { tab: Tab; label: string; icon: LucideIcon; onlyOnPhone?: boolean }[] = [
  { tab: 'hoje', label: 'Hoje', icon: CalendarDays },
  { tab: 'plano', label: 'Plano', icon: ClipboardList },
  { tab: 'peso', label: 'Peso', icon: Scale },
  { tab: 'perfil', label: 'Perfil', icon: UserRound, onlyOnPhone: true },
]

const ENTER: Record<NonNullable<TabDirection> | 'none', string> = {
  next: 'animate-in fade-in slide-in-from-right-4 duration-300 motion-reduce:animate-none',
  previous: 'animate-in fade-in slide-in-from-left-4 duration-300 motion-reduce:animate-none',
  none: '',
}

function App() {
  const { session, retry, signOut, deleteAccount } = useSession()
  const tab = useHashTab()
  const direction = useTabDirection(tab)
  const theme = useTheme()
  const isDesktop = useIsDesktop()

  if (session.status === 'loading') {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <Spinner className="size-6 text-muted-foreground" aria-label="Carregando a sessão" />
      </main>
    )
  }
  if (session.status === 'error') {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 px-6">
        <ErrorAlert title="Não foi possível abrir o app">{session.message}</ErrorAlert>
        <Button variant="outline" onClick={retry}>
          Tentar de novo
        </Button>
      </main>
    )
  }
  if (session.status === 'signed-out') return <LoginPage />

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh pb-28 md:pb-0 md:pl-60">
        <header className="max-md:contents md:fixed md:inset-y-0 md:left-0 md:w-60">
          <div aria-hidden className="glass absolute inset-0 -z-10 max-md:hidden md:border-y-0 md:border-r md:border-l-0" />
          <div className="max-md:contents md:flex md:h-full md:flex-col md:items-stretch md:gap-8 md:px-3 md:py-6">
            <span className="text-xl font-semibold tracking-tight max-md:hidden md:px-3">Lyra</span>
            <nav
              aria-label="Principal"
              className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 flex justify-around rounded-full p-1.5 max-md:glass md:static md:flex-col md:justify-start md:gap-1 md:rounded-none md:p-0"
            >
              {NAV.map(({ tab: target, label, icon: Icon, onlyOnPhone }) => (
                <a
                  key={target}
                  href={`#${target}`}
                  aria-current={tab === target ? 'page' : undefined}
                  className={`relative isolate flex flex-1 flex-col items-center gap-0.5 rounded-full px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-accent-foreground md:flex-none md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-2.5 md:text-sm md:hover:bg-muted${onlyOnPhone ? ' md:hidden' : ''}`}
                >
                  {tab === target && (
                    <motion.span
                      layoutId="nav-pill"
                      aria-hidden
                      className="absolute inset-0 -z-10 rounded-full bg-accent md:rounded-xl"
                      transition={{ type: 'spring', duration: 0.4, bounce: 0.15 }}
                    />
                  )}
                  <Icon className="size-5" aria-hidden />
                  {label}
                </a>
              ))}
            </nav>
            {isDesktop && (
              <div className="flex min-w-0 items-center gap-3 md:mt-auto md:flex-row-reverse md:justify-end md:px-1">
                <span className="truncate text-sm text-muted-foreground">{session.user.name}</span>
                <AccountMenu user={session.user} theme={theme.choice} onThemeChange={theme.choose} signOut={signOut} deleteAccount={deleteAccount} />
              </div>
            )}
          </div>
        </header>
        <main className="px-4 py-6 max-md:pt-[calc(env(safe-area-inset-top)+1.5rem)] lg:px-8">
          <div key={tab} className={ENTER[direction ?? 'none']}>
            {tab === 'hoje' && <TodayPage />}
            {tab === 'plano' && <PlansPage />}
            {tab === 'peso' && <WeightPage />}
            {tab === 'perfil' && (
              <ProfilePage user={session.user} theme={theme.choice} onThemeChange={theme.choose} signOut={signOut} deleteAccount={deleteAccount} />
            )}
          </div>
        </main>
      </div>
    </MotionConfig>
  )
}

export default App
