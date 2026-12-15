import { ChevronLeft } from 'lucide-react'

type Props = {
  title: string
  backHref: string
  backLabel: string
  onBack?: () => void
}

export function SubpageHeader({ title, backHref, backLabel, onBack }: Props) {
  return (
    <div className="relative flex min-h-10 items-center justify-center">
      <a
        href={backHref}
        aria-label={backLabel}
        onClick={
          onBack &&
          ((event) => {
            event.preventDefault()
            onBack()
          })
        }
        className="absolute left-0 flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ChevronLeft aria-hidden className="size-6" />
      </a>
      <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
    </div>
  )
}
