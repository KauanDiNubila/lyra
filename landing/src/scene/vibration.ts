export type Mode = { position: number; velocity: number }
export type Vibration = Mode[]

export const MAX_AMPLITUDE = 0.42
const MODE_COUNT = 3
const BASE_FREQUENCY = 24
const BASE_DAMPING = 1.1

export function createVibration(): Vibration {
  return Array.from({ length: MODE_COUNT }, () => ({ position: 0, velocity: 0 }))
}

function frequencyOf(index: number): number {
  return BASE_FREQUENCY * (index + 1)
}

function amplitudeOf(mode: Mode, index: number): number {
  return Math.hypot(mode.position, mode.velocity / frequencyOf(index))
}

export function pluck(vibration: Vibration, place: number, strength: number): void {
  vibration.forEach((mode, index) => {
    const order = index + 1
    const limit = MAX_AMPLITUDE / order ** 2
    mode.velocity += (strength * Math.sin(order * Math.PI * place) * frequencyOf(index)) / order ** 2
    if (amplitudeOf(mode, index) > limit) {
      const room = Math.max(limit ** 2 - mode.position ** 2, 0)
      mode.velocity = Math.sign(mode.velocity) * frequencyOf(index) * Math.sqrt(room)
    }
  })
}

export function advance(vibration: Vibration, seconds: number): void {
  vibration.forEach((mode, index) => {
    const frequency = frequencyOf(index)
    const decay = Math.exp(-BASE_DAMPING * (index + 1) * seconds)
    const cos = Math.cos(frequency * seconds)
    const sin = Math.sin(frequency * seconds)
    const { position, velocity } = mode
    mode.position = decay * (position * cos + (velocity / frequency) * sin)
    mode.velocity = decay * (velocity * cos - position * frequency * sin)
  })
}
