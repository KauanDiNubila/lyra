export const PHONE_SHEET_CLASS =
  'glass mx-auto max-w-lg rounded-t-3xl border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] pb-[max(2.5rem,calc(env(safe-area-inset-bottom)_+_1rem))]'

export const PANEL_SHEET_CLASS =
  'glass border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] data-[side=bottom]:mx-auto data-[side=bottom]:max-w-lg data-[side=bottom]:rounded-t-3xl data-[side=bottom]:pb-[max(2.5rem,calc(env(safe-area-inset-bottom)_+_1rem))] data-[side=right]:w-full data-[side=right]:overflow-y-auto data-[side=right]:sm:max-w-md'

export const ADD_SHEET_CLASS = `${PANEL_SHEET_CLASS} data-[side=bottom]:bottom-0 data-[side=bottom]:max-h-none data-[side=bottom]:h-[calc(var(--visual-height,100dvh)*0.9_+_var(--keyboard-inset,0px))] data-[side=bottom]:pb-[calc(var(--keyboard-inset,0px)_+_max(2.5rem,calc(env(safe-area-inset-bottom)_+_1rem)))] data-[side=bottom]:has-[[data-searching=true]]:h-[calc(var(--visual-height,100dvh)_-_0.5rem_+_var(--keyboard-inset,0px))]`

export const SHEET_WITH_SEARCH_STEP_CLASS = `${PANEL_SHEET_CLASS} data-[side=bottom]:has-[[type=search]]:h-dvh`
