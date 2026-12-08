import { useId, type SVGProps } from 'react'

type NavIconProps = SVGProps<SVGSVGElement> & { weight?: 'regular' | 'fill' }

export function CalendarIcon({ weight = 'regular', ...props }: NavIconProps) {
  const maskId = useId()
  if (weight === 'fill') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <path d="M3 10h18" stroke="black" strokeWidth="1.5" />
        </mask>
        <rect x="3" y="4" width="18" height="17.25" rx="4.75" mask={`url(#${maskId})`} />
        <path d="M8 2.5v3.5M16 2.5v3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" {...props}>
      <rect x="3.75" y="4.75" width="16.5" height="15.75" rx="4" />
      <path d="M8 2.75v3.5M16 2.75v3.5M3.75 10h16.5" />
    </svg>
  )
}

export function PlanIcon({ weight = 'regular', ...props }: NavIconProps) {
  const maskId = useId()
  if (weight === 'fill') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <path d="M8.5 9.5h7M8.5 14h5" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
        </mask>
        <rect x="3.5" y="2" width="17" height="20" rx="5.25" mask={`url(#${maskId})`} />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" {...props}>
      <rect x="4.25" y="2.75" width="15.5" height="18.5" rx="4.5" />
      <path d="M8.5 9.5h7M8.5 14h5" />
    </svg>
  )
}

export function WeightIcon({ weight = 'regular', ...props }: NavIconProps) {
  const maskId = useId()
  if (weight === 'fill') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <path d="M12 16.25V10" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
        </mask>
        <path d="M1.75 17.25a10.25 10.25 0 0 1 20.5 0z" mask={`url(#${maskId})`} />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" {...props}>
      <path d="M2.5 16.75a9.5 9.5 0 0 1 19 0" />
      <path d="M12 16.75V9.75" />
    </svg>
  )
}

export function ProfileIcon({ weight = 'regular', ...props }: NavIconProps) {
  if (weight === 'fill') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <circle cx="12" cy="8" r="4.75" />
        <path d="M3.75 21a8.25 8.25 0 0 1 16.5 0z" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.25a7.5 7.5 0 0 1 15 0" />
    </svg>
  )
}

export function SummaryIcon({ weight = 'regular', ...props }: NavIconProps) {
  if (weight === 'fill') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <rect x="3" y="12" width="5" height="9" rx="1.75" />
        <rect x="9.5" y="3" width="5" height="18" rx="1.75" />
        <rect x="16" y="8" width="5" height="13" rx="1.75" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" {...props}>
      <rect x="3.75" y="12.75" width="3.5" height="7.5" rx="1.25" />
      <rect x="10.25" y="3.75" width="3.5" height="16.5" rx="1.25" />
      <rect x="16.75" y="8.75" width="3.5" height="11.5" rx="1.25" />
    </svg>
  )
}
