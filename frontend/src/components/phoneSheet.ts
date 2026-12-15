export const PHONE_SHEET_CLASS =
  'glass mx-auto max-w-lg rounded-t-3xl border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] pb-(--sheet-bottom-space)'

export const PANEL_SHEET_CLASS =
  'glass border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] data-[side=bottom]:mx-auto data-[side=bottom]:max-w-lg data-[side=bottom]:rounded-t-3xl data-[side=bottom]:pb-(--sheet-bottom-space) data-[side=right]:w-full data-[side=right]:overflow-y-auto data-[side=right]:sm:max-w-md'

export const SHEET_WITH_SEARCH_STEP_CLASS = `${PANEL_SHEET_CLASS} data-[side=bottom]:has-[[type=search]]:h-dvh`
