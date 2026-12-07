import { smooth } from './story.ts'

export type StringPose = { x: number; y: number; z: number; tiltX: number; tiltZ: number; thickness: number }
export type CameraPose = { distance: number; drop: number; back: number }

export const LUNCH = 1
const MIDDLE_STRING = 2
const LAST_MOMENT = 4

function poseOf(moment: number, index: number, portrait: boolean): StringPose {
  const middle = index - MIDDLE_STRING
  const fromLunch = index - LUNCH
  const straight = { y: 0, z: 0, tiltX: 0, tiltZ: 0 }
  if (moment === 0) {
    const tiltZ = (portrait ? -0.14 : -0.3) + middle * 0.028
    const x = portrait ? middle * 0.95 + 0.3 : middle * 1.75 + 3.5
    return { x, y: portrait ? 1 : 0, z: middle * 0.75, tiltX: -0.12, tiltZ, thickness: portrait ? 0.6 : 1 }
  }
  if (moment === 1) return { ...straight, x: portrait ? middle * 0.76 : middle * 1.15 + 2.9, thickness: portrait ? 0.4 : 0.7 }
  if (moment < LAST_MOMENT) return { ...straight, x: portrait ? fromLunch * 1.15 - 0.4 : fromLunch * 2.5 + 2.3, thickness: portrait ? 0.6 : 1.1 }
  return { ...straight, x: middle * 1.5, z: 0.75, thickness: 1 }
}

function cameraOf(moment: number, portrait: boolean, aspect: number): CameraPose {
  if (moment < LAST_MOMENT) return { distance: 13, drop: 0, back: 0 }
  return { distance: portrait ? Math.max(36 / aspect, 76) : 64, drop: portrait ? 7 : 0, back: 1 }
}

function between<Pose extends Record<string, number>>(from: Pose, to: Pose, part: number): Pose {
  const entries = Object.keys(from).map((key) => [key, from[key] + (to[key] - from[key]) * part])
  return Object.fromEntries(entries) as Pose
}

export function stringPose(moment: number, index: number, portrait: boolean): StringPose {
  const from = Math.floor(moment)
  const to = Math.min(from + 1, LAST_MOMENT)
  return between(poseOf(from, index, portrait), poseOf(to, index, portrait), smooth(moment - from))
}

export function cameraPose(moment: number, portrait: boolean, aspect: number): CameraPose {
  const from = Math.floor(moment)
  const to = Math.min(from + 1, LAST_MOMENT)
  return between(cameraOf(from, portrait, aspect), cameraOf(to, portrait, aspect), smooth(moment - from))
}
