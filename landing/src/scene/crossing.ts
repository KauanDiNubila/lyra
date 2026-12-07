export type Point = { x: number; y: number }

function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x
}

export function crossingPlace(from: Point, to: Point, start: Point, end: Point): number | null {
  const path = { x: to.x - from.x, y: to.y - from.y }
  const line = { x: end.x - start.x, y: end.y - start.y }
  const divisor = cross(path, line)
  if (divisor === 0) return null
  const gap = { x: start.x - from.x, y: start.y - from.y }
  const alongPath = cross(gap, line) / divisor
  const alongLine = cross(gap, path) / divisor
  const crosses = alongPath >= 0 && alongPath <= 1 && alongLine >= 0 && alongLine <= 1
  return crosses ? alongLine : null
}

export function nearestPlace(point: Point, start: Point, end: Point): { place: number; distance: number } {
  const line = { x: end.x - start.x, y: end.y - start.y }
  const raw = ((point.x - start.x) * line.x + (point.y - start.y) * line.y) / (line.x ** 2 + line.y ** 2)
  const place = Math.min(Math.max(raw, 0), 1)
  return { place, distance: Math.hypot(point.x - start.x - line.x * place, point.y - start.y - line.y * place) }
}
