import { describe, expect, it } from 'vitest'
import { parsePlanFile, planFileName } from './planApi.ts'

describe('planFileName', () => {
  it('names the file after the plan without characters a file name cannot have', () => {
    expect(planFileName('Cutting')).toBe('Cutting.json')
    expect(planFileName('Dieta 12/2026: fase "1"')).toBe('Dieta 12-2026- fase -1.json')
  })

  it('falls back to plano when nothing is left of the name', () => {
    expect(planFileName('///')).toBe('plano.json')
  })
})

describe('parsePlanFile', () => {
  it('reads the JSON text', () => {
    expect(parsePlanFile('{"version": 1}')).toEqual({ version: 1 })
  })

  it('explains a text that is not JSON', () => {
    expect(() => parsePlanFile('arroz 320 g')).toThrow(/não é um arquivo de plano válido/)
  })
})
