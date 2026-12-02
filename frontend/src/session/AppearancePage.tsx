import { Check } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { isThemeChoice, type ThemeChoice } from '../theme.ts'
import { THEME_LABELS } from './accountActions.ts'
import { SubpageHeader } from './SettingsList.tsx'

type Props = {
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
}

function MiniScreen({ scope, className }: { scope: 'light' | 'dark'; className?: string }) {
  return (
    <span className={cn(scope, 'absolute inset-0 flex flex-col gap-1.5 bg-background p-2.5', className)}>
      <span className="h-2 w-8 rounded-full bg-accent" />
      <span className="h-7 rounded-md border bg-card" />
      <span className="h-1.5 w-10 rounded-full bg-muted-foreground/40" />
      <span className="h-1.5 w-6 rounded-full bg-muted-foreground/40" />
    </span>
  )
}

function ThemePreview({ choice }: { choice: ThemeChoice }) {
  return (
    <span aria-hidden className="relative block h-28 w-full overflow-hidden rounded-xl border">
      {choice === 'system' ? (
        <>
          <MiniScreen scope="dark" />
          <MiniScreen scope="light" className="[clip-path:polygon(0_0,100%_0,0_100%)]" />
        </>
      ) : (
        <MiniScreen scope={choice} />
      )}
    </span>
  )
}

export function AppearancePage({ theme, onThemeChange }: Props) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <SubpageHeader title="Aparência" />
      <ToggleGroup
        type="single"
        spacing={3}
        aria-label="Aparência"
        className="grid w-full grid-cols-3"
        value={theme}
        onValueChange={(value) => isThemeChoice(value) && onThemeChange(value)}
      >
        {THEME_LABELS.map(({ value, label }) => (
          <ToggleGroupItem
            key={value}
            value={value}
            className="h-auto flex-col items-stretch gap-2.5 rounded-2xl border bg-card p-2 pb-3 data-[state=on]:bg-card data-[state=on]:ring-2 data-[state=on]:ring-accent"
          >
            <ThemePreview choice={value} />
            <span className="flex items-center justify-center gap-1 text-sm font-medium">
              {label}
              {value === theme && <Check aria-hidden className="size-3.5" />}
            </span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="px-1 text-center text-sm text-muted-foreground">
        Sistema segue a aparência do aparelho e muda sozinho, de dia e de noite.
      </p>
    </div>
  )
}
