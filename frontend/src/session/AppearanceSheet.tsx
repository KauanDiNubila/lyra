import { Check, Moon } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { isThemeChoice, type ThemeChoice } from '../theme.ts'
import { THEME_LABELS } from './accountActions.ts'
import { SettingsRow } from './SettingsList.tsx'

type Props = {
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
}

const DESCRIPTIONS: Record<ThemeChoice, string> = {
  system: 'Segue o aparelho',
  light: 'Sempre claro',
  dark: 'Sempre escuro',
}

function Thumbnail({ choice }: { choice: ThemeChoice }) {
  return (
    <span aria-hidden className="relative block size-9 shrink-0 overflow-hidden rounded-full border">
      {choice === 'system' ? (
        <>
          <span className="dark absolute inset-0 bg-background" />
          <span className="light absolute inset-0 bg-background [clip-path:polygon(0_0,100%_0,0_100%)]" />
        </>
      ) : (
        <span className={`${choice} absolute inset-0 bg-background`} />
      )}
    </span>
  )
}

export function AppearanceSheet({ theme, onThemeChange }: Props) {
  const current = THEME_LABELS.find(({ value }) => value === theme)

  return (
    <Sheet>
      <SheetTrigger asChild>
        <SettingsRow icon={Moon} label="Aparência" value={current?.label} hasChevron />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="glass mx-auto max-w-lg rounded-t-3xl border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div aria-hidden className="mx-auto mt-2 h-1 w-9 rounded-full bg-muted-foreground/40" />
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg">Aparência</SheetTitle>
          <SheetDescription>Escolha como o Lyra aparece neste aparelho.</SheetDescription>
        </SheetHeader>
        <ToggleGroup
          type="single"
          orientation="vertical"
          spacing={0}
          aria-label="Aparência"
          className="mx-4 w-auto"
          value={theme}
          onValueChange={(value) => isThemeChoice(value) && onThemeChange(value)}
        >
          {THEME_LABELS.map(({ value, label }) => (
            <ToggleGroupItem
              key={value}
              value={value}
              className="h-16 justify-start gap-3 rounded-xl px-2 data-[state=on]:bg-transparent"
            >
              <Thumbnail choice={value} />
              <span className="flex flex-1 flex-col items-start">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-xs font-normal text-muted-foreground">{DESCRIPTIONS[value]}</span>
              </span>
              {value === theme && <Check aria-hidden className="size-4" />}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </SheetContent>
    </Sheet>
  )
}
