export const TODAY_HASH = '#hoje'

export const DAY_PAGES = ['adicionar', 'trocar'] as const

export type DayPage = (typeof DAY_PAGES)[number]
