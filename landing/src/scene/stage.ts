import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { crossingPlace, nearestPlace, type Point } from './crossing.ts'
import { bendOf, gramsAfterDrag } from '../portion.ts'
import { cameraPose, LUNCH, stringPose } from './poses.ts'
import { changeAmount, labelAmount, momentAt, smooth } from './story.ts'
import { createStrings, STRING_LENGTH, STRING_RADII, type LyraString } from './strings.ts'
import { advance, pluck } from './vibration.ts'

const TAP_DISTANCE = 36
const LONGEST_STEP = 0.1
const DUST_COUNT = 260
const REACHABLE_PART = 0.77
const LYRE_TURN = -0.32
const LYRE_START_SCALE = 1.7
const LABEL_BOTTOM = 0.31
const LABEL_SMALLEST_TOP = 76
const LABEL_GAP = 8
const GRAB_DISTANCE = 60

function tokenColor(name: string): THREE.Color {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas 2D is not available')
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name)
  context.fillRect(0, 0, 1, 1)
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data
  return new THREE.Color().setRGB(red / 255, green / 255, blue / 255, THREE.SRGBColorSpace)
}

function studioLight(renderer: THREE.WebGLRenderer): THREE.Texture {
  const studio = new THREE.Scene()
  studio.background = new THREE.Color().setScalar(0.22)
  const panel = (x: number, y: number, z: number, width: number, height: number, power: number) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power), side: THREE.DoubleSide })
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
    mesh.position.set(x, y, z)
    mesh.lookAt(0, 0, 0)
    studio.add(mesh)
  }
  panel(-7, 2, 3, 1.6, 14, 9)
  panel(8, 3, -1, 2.4, 14, 5)
  panel(2, 9, 4, 5, 1.5, 4)
  panel(1, -3, 9, 0.5, 9, 2)
  const generator = new THREE.PMREMGenerator(renderer)
  const texture = generator.fromScene(studio, 0.02).texture
  generator.dispose()
  return texture
}

function createDust(): THREE.Points {
  const positions = new Float32Array(DUST_COUNT * 3)
  for (let index = 0; index < DUST_COUNT; index++) {
    positions.set([THREE.MathUtils.randFloatSpread(22), THREE.MathUtils.randFloatSpread(14), THREE.MathUtils.randFloat(-8, 6)], index * 3)
  }
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return new THREE.Points(geometry, new THREE.PointsMaterial({ color: tokenColor('--foreground'), size: 0.028, transparent: true, opacity: 0.3, depthWrite: false }))
}

function placeStrings(strings: LyraString[], moment: number, portrait: boolean): void {
  strings.forEach(({ object }, index) => {
    const pose = stringPose(moment, index, portrait)
    object.position.set(pose.x, pose.y, pose.z)
    object.rotation.set(pose.tiltX, 0, pose.tiltZ)
    object.scale.set(pose.thickness, 1, pose.thickness)
  })
}

type StageOptions = {
  canvas: HTMLCanvasElement
  sections: HTMLElement[]
  labels: HTMLElement[]
  getGrams: () => number
  onDrag: (grams: number) => void
  reduceMotion: boolean
  onFailed: (error: unknown) => void
}

export function startStage({ canvas, sections, labels, getGrams, onDrag, reduceMotion, onFailed }: StageOptions): { refresh: () => void } {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

  const scene = new THREE.Scene()
  scene.environment = studioLight(renderer)
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 140)
  const strings = createStrings(tokenColor('--primary'))
  const dust = createDust()
  const instrument = new THREE.Group()
  const lyre = new THREE.Group()
  instrument.add(lyre, ...strings.map((string) => string.object))
  scene.add(dust, instrument)

  const look = { x: 0, y: 0 }
  const lookTarget = { x: 0, y: 0 }
  let pointer: Point | null = null
  let moment = 0
  let drag: { id: number; x: number; grams: number } | null = null
  let lastTime = 0
  let introTime = 0
  let introNext = 0
  let running = false
  let lost = false
  let onScreen = true

  const toScreen = (string: LyraString, y: number): Point => {
    const point = new THREE.Vector3(string.bend, y, 0).applyMatrix4(string.object.matrixWorld).project(camera)
    const box = canvas.getBoundingClientRect()
    return { x: box.left + ((point.x + 1) / 2) * box.width, y: box.top + ((1 - point.y) / 2) * box.height }
  }

  const reach = (string: LyraString) => {
    const half = (STRING_LENGTH * REACHABLE_PART) / 2
    return { start: toScreen(string, -half), end: toScreen(string, half) }
  }

  const toPlace = (place: number) => 0.5 + (place - 0.5) * REACHABLE_PART

  const isPortrait = () => camera.aspect < 0.9

  const targetMoment = () => {
    const exact = momentAt(scrollY, sections.map((section) => section.offsetTop))
    return reduceMotion ? Math.round(exact) : exact
  }

  const fullBend = () => (isPortrait() ? 0.8 : 1.5)

  const targetBend = () => bendOf(getGrams()) * fullBend() * changeAmount(moment)

  const pixelsForFullBend = () => {
    const visibleHeight = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    return ((fullBend() * strings[LUNCH].object.scale.x) / visibleHeight) * canvas.clientHeight
  }

  const placeLabels = () => {
    const tallest = Math.max(...labels.map((label) => label.offsetHeight))
    const bottom = Math.max(canvas.clientHeight * LABEL_BOTTOM, LABEL_SMALLEST_TOP + tallest)
    const visibleHeight = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const height = (0.5 - bottom / canvas.clientHeight) * visibleHeight
    labels.forEach((label, index) => {
      const { x } = toScreen(strings[index], height)
      const radius = (STRING_RADII[index] * strings[index].object.scale.x * canvas.clientHeight) / visibleHeight
      label.style.transform = `translate(${x + radius + LABEL_GAP}px, ${bottom - label.offsetHeight}px) rotate(180deg)`
      label.style.opacity = String(labelAmount(moment, index))
    })
  }

  const render = () => {
    const { lerp } = THREE.MathUtils
    const { distance, drop, back } = cameraPose(moment, isPortrait(), camera.aspect)
    placeStrings(strings, moment, isPortrait())
    strings[LUNCH].light = smooth(moment - 1) * 0.75
    lyre.visible = back > 0
    lyre.scale.setScalar(lerp(LYRE_START_SCALE, 1, back))
    instrument.rotation.y = (LYRE_TURN + look.x * 0.5) * back
    instrument.updateMatrixWorld()
    camera.position.set(look.x * 0.7, -look.y * 0.4, distance)
    camera.lookAt(0, 0, 0)
    camera.position.y -= drop
    camera.updateMatrixWorld()
    strings.forEach((string) => string.update())
    placeLabels()
    renderer.render(scene, camera)
  }

  const snap = () => {
    moment = targetMoment()
    strings[LUNCH].bend = targetBend()
    if (!lost) render()
  }

  const frame = (time: number) => {
    const seconds = Math.min(Math.max(time - lastTime, 0) / 1000, LONGEST_STEP)
    lastTime = time
    introTime += seconds
    while (introNext < strings.length && introTime > 0.35 + introNext * 0.16) {
      pluck(strings[introNext].vibration, 0.42, 0.34)
      introNext++
    }
    const follow = 1 - Math.exp(-4 * seconds)
    look.x += (lookTarget.x - look.x) * follow
    look.y += (lookTarget.y - look.y) * follow
    const quickFollow = 1 - Math.exp(-9 * seconds)
    moment += (targetMoment() - moment) * quickFollow
    strings[LUNCH].bend += (targetBend() - strings[LUNCH].bend) * quickFollow
    dust.rotation.y += seconds * 0.012
    strings.forEach((string) => advance(string.vibration, seconds))
    render()
  }

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (clientWidth === 0 || clientHeight === 0) return
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    pointer = null
    snap()
  }

  const onMove = (event: PointerEvent) => {
    const next = { x: event.clientX, y: event.clientY }
    if (event.pointerType === 'mouse') {
      lookTarget.x = next.x / innerWidth - 0.5
      lookTarget.y = next.y / innerHeight - 0.5
    }
    if (drag && event.pointerId === drag.id) {
      onDrag(gramsAfterDrag(drag.grams, next.x - drag.x, pixelsForFullBend()))
    } else if (pointer) {
      const speed = Math.hypot(next.x - pointer.x, next.y - pointer.y)
      const strength = Math.sign(next.x - pointer.x || 1) * Math.min(0.12 + speed * 0.004, 0.4)
      for (const string of strings) {
        const { start, end } = reach(string)
        const place = crossingPlace(pointer, next, start, end)
        if (place !== null) pluck(string.vibration, toPlace(place), strength)
      }
    }
    pointer = next
  }

  const onDown = (event: PointerEvent) => {
    if (lost) return
    const point = { x: event.clientX, y: event.clientY }
    pointer = point
    if (event.target instanceof Element && event.target.closest('a, input')) return
    const hits = strings.map((string) => {
      const { start, end } = reach(string)
      return { string, ...nearestPlace(point, start, end) }
    })
    const closest = hits.sort((a, b) => a.distance - b.distance)[0]
    const canGrab = closest.string === strings[LUNCH] && Math.abs(moment - 3) < 0.4
    if (canGrab && closest.distance <= GRAB_DISTANCE) {
      drag = { id: event.pointerId, x: point.x, grams: getGrams() }
      return
    }
    if (closest.distance <= TAP_DISTANCE) pluck(closest.string.vibration, toPlace(closest.place), 0.3)
  }

  const forgetPointer = () => {
    pointer = null
  }

  const stopDrag = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId) return
    drag = null
    pluck(strings[LUNCH].vibration, 0.5, 0.12)
  }

  const keepText = (event: Event) => {
    if (drag) event.preventDefault()
  }

  const forgetTouch = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') forgetPointer()
  }

  const fail = (error: unknown) => {
    lost = true
    setRunning()
    onFailed(error)
  }

  const setRunning = () => {
    const shouldRun = !reduceMotion && !lost && onScreen && !document.hidden
    if (shouldRun === running) return
    running = shouldRun
    lastTime = performance.now()
    renderer.setAnimationLoop(shouldRun ? frame : null)
  }

  resize()
  new ResizeObserver(resize).observe(canvas)
  canvas.addEventListener('webglcontextlost', () => {
    fail(new Error('The WebGL context was lost'))
  })
  new GLTFLoader()
    .loadAsync('/models/lyre.glb')
    .then((model) => {
      lyre.add(model.scene)
      lyre.visible = true
      renderer.compile(scene, camera)
      if (!running && !lost) render()
    })
    .catch(fail)

  if (reduceMotion) {
    addEventListener('scroll', snap, { passive: true })
    return { refresh: snap }
  }

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    setRunning()
  }).observe(canvas)
  document.addEventListener('visibilitychange', setRunning)
  addEventListener('pointermove', onMove, { passive: true })
  addEventListener('pointerdown', onDown, { passive: true })
  addEventListener('pointerup', forgetTouch)
  addEventListener('pointerup', stopDrag)
  addEventListener('pointercancel', stopDrag)
  document.addEventListener('selectstart', keepText)
  addEventListener('pointercancel', forgetPointer)
  document.documentElement.addEventListener('pointerleave', forgetPointer)
  setRunning()
  return { refresh: () => {} }
}
