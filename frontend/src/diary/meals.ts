const DEFAULT_MEALS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Ceia']

export function suggestMeals(existing: string[]): string[] {
  return [...new Set([...existing, ...DEFAULT_MEALS])]
}

export function mealForHour(hour: number): string {
  if (hour < 10) return 'Café da manhã'
  if (hour < 15) return 'Almoço'
  if (hour < 18) return 'Lanche'
  if (hour < 22) return 'Jantar'
  return 'Ceia'
}
