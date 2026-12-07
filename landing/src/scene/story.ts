export function smooth(value: number): number {
  const part = Math.min(Math.max(value, 0), 1)
  return part * part * (3 - 2 * part)
}

export function momentAt(scrolled: number, tops: number[]): number {
  const next = tops.findIndex((top) => top > scrolled)
  if (next === -1) return tops.length - 1
  if (next === 0) return 0
  const start = tops[next - 1]
  return next - 1 + (scrolled - start) / (tops[next] - start)
}

export function changeAmount(moment: number): number {
  return moment < 3 ? smooth(moment - 1) : 1 - smooth(moment - 3)
}

export function labelAmount(moment: number, index: number): number {
  const entering = smooth((moment - 0.5 - index * 0.07) / 0.2)
  const leaving = smooth((moment - 1.2) / 0.25)
  return entering * (1 - leaving)
}
