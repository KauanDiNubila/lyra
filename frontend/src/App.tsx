import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { TodayPage } from './diary/TodayPage.tsx'
import { useOpenDayPage } from './diary/useDayPage.ts'
import { BottomNav, Sidebar } from './Navigation.tsx'
import { useOnline } from './offline/useOnline.ts'
import { PlansPage } from './plans/PlansPage.tsx'
import { LoginPage } from './session/LoginPage.tsx'
import { ProfilePage } from './session/ProfilePage.tsx'
import { useSession } from './session/useSession.ts'
import { SummaryPage } from './summary/SummaryPage.tsx'
import { useTheme } from './theme.ts'
import { useIsDesktop } from './useIsDesktop.ts'
import { ENTER_CLASS, useDirection } from './useDirection.ts'
import { TABS, useHashTab } from './useHashTab.ts'
import { WeightPage } from './weight/WeightPage.tsx'

function App() {
  const { session, retry, refreshUser, signOut, deleteAccount } = useSession()
  const tab = useHashTab()
  const isDayPageOpen = useOpenDayPage() !== null
  const direction = useDirection(TABS.indexOf(tab))
  const theme = useTheme()
  const isDesktop = useIsDesktop()
  const isOnline = useOnline()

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
    <div className="min-h-dvh pb-28 md:pb-0 md:pl-60">
      {isDesktop ? (
        <Sidebar
          tab={tab}
          user={session.user}
          theme={theme.choice}
          onThemeChange={theme.choose}
          signOut={signOut}
          deleteAccount={deleteAccount}
        />
      ) : (
        !isDayPageOpen && <BottomNav tab={tab} />
      )}
      <main className="px-4 py-6 lg:px-8">
        {!isOnline && (
          <p role="status" className="mx-auto mb-4 max-w-3xl rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground lg:max-w-6xl">
            Sem internet. Você vê os últimos dados salvos, e o que marcar é enviado quando a conexão voltar.
          </p>
        )}
        <div key={tab} className={direction ? ENTER_CLASS[direction] : undefined}>
          {tab === 'hoje' && <TodayPage />}
          {tab === 'resumo' && <SummaryPage />}
          {tab === 'plano' && <PlansPage />}
          {tab === 'peso' && <WeightPage />}
          {tab === 'perfil' && (
            <ProfilePage
              user={session.user}
              theme={theme.choice}
              onThemeChange={theme.choose}
              refreshUser={refreshUser}
              signOut={signOut}
              deleteAccount={deleteAccount}
            />
          )}
        </div>
      </main>
    </div>
  )
}

export default App
