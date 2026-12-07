import * as THREE from 'three'
import { createVibration, type Vibration } from './vibration.ts'

export const STRING_LENGTH = 26
export const STRING_RADII = [0.055, 0.085, 0.125, 0.175, 0.24]

const DISPLACE = `
uniform vec3 uModes;
uniform float uBend;
vec3 displaceString(vec3 p) {
  float u = p.y / ${STRING_LENGTH.toFixed(1)} + 0.5;
  float wave = uModes.x * sin(PI * u) + uModes.y * sin(2.0 * PI * u) + uModes.z * sin(3.0 * PI * u);
  float bend = uBend * exp(-pow(p.y / 2.6, 2.0));
  return p + vec3(wave + bend, 0.0, wave * 0.35);
}`

type Uniforms = {
  uModes: { value: THREE.Vector3 }
  uBend: { value: number }
  uLight: { value: number }
  uAccent: { value: THREE.Color }
}

export type LyraString = { object: THREE.Group; vibration: Vibration; bend: number; light: number; update: () => void }

function metal(uniforms: Uniforms, radius: number): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color: 0xd9d9d9, metalness: 1, roughness: 0.26 })
  const turnsPerUnit = (13 / radius).toFixed(2)
  material.customProgramCacheKey = () => `string-${turnsPerUnit}`
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${DISPLACE}\nvarying vec3 vAxis;\nvarying vec3 vRest;`)
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = displaceString(position);
        vAxis = normalMatrix * vec3(0.0, 1.0, 0.0);
        vRest = position;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLight;\nuniform vec3 uAccent;\nvarying vec3 vAxis;\nvarying vec3 vRest;')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float turns = vRest.y * ${turnsPerUnit};
        float detail = 1.0 - smoothstep(0.9, 2.6, fwidth(turns));
        normal = normalize(normal + normalize(vAxis) * cos(turns + atan(vRest.z, vRest.x)) * 0.32 * detail);`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, uAccent, uLight);`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float facing = abs(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance += uAccent * uLight * 0.85 * pow(facing, 1.2);`,
      )
  }
  return material
}

function createString(radius: number, accent: THREE.Color): LyraString {
  const uniforms: Uniforms = { uModes: { value: new THREE.Vector3() }, uBend: { value: 0 }, uLight: { value: 0 }, uAccent: { value: accent } }
  const vibration = createVibration()
  const object = new THREE.Group()
  object.add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, STRING_LENGTH, 28, 160, true), metal(uniforms, radius)))
  object.traverse((child) => {
    child.frustumCulled = false
  })
  const string: LyraString = {
    object,
    vibration,
    bend: 0,
    light: 0,
    update: () => {
      uniforms.uModes.value.fromArray(vibration.map((mode) => mode.position))
      uniforms.uBend.value = string.bend
      uniforms.uLight.value = string.light
    },
  }
  return string
}

export function createStrings(accent: THREE.Color): LyraString[] {
  return STRING_RADII.map((radius) => createString(radius, accent))
}
