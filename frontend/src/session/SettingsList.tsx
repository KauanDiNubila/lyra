import type { ComponentProps, ComponentType, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SettingsGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      {title && <h2 className="px-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</h2>}
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">{children}</ul>
    </section>
  )
}

type RowContentProps = {
  icon: ComponentType<{ className?: string }>
  label: string
  value?: string
  hasChevron?: boolean
}

const ROW_CLASS = 'flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted disabled:opacity-50'

function RowContent({ icon: Icon, label, value, hasChevron }: RowContentProps) {
  return (
    <>
      <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Icon className="size-4" />
      </span>
      <span className="flex-1">{label}</span>
      {value && <span className="text-muted-foreground">{value}</span>}
      {hasChevron && <ChevronRight aria-hidden className="size-4 text-muted-foreground" />}
    </>
  )
}

export function SettingsRow({ isDanger, className, ...props }: ComponentProps<'button'> & RowContentProps & { isDanger?: boolean }) {
  const { icon, label, value, hasChevron, ...buttonProps } = props
  return (
    <li>
      <button type="button" {...buttonProps} className={cn(ROW_CLASS, isDanger && 'text-destructive', className)}>
        <RowContent icon={icon} label={label} value={value} hasChevron={hasChevron} />
      </button>
    </li>
  )
}

export function SettingsLink({ href, ...content }: RowContentProps & { href: string }) {
  return (
    <li>
      <a href={href} className={ROW_CLASS}>
        <RowContent {...content} />
      </a>
    </li>
  )
}
