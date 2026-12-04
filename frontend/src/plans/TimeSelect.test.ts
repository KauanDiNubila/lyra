import { describe, expect, it } from 'vitest'
import { timeOptions } from './TimeSelect.tsx'

describe('timeOptions', () => {
  it('offers every quarter hour of the day', () => {
    const options = timeOptions(null)
    expect(options).toHaveLength(96)
    expect(options.slice(0, 3)).toEqual(['00:00', '00:15', '00:30'])
    expect(options.at(-1)).toBe('23:45')
  })

  it('keeps a saved time that is off the quarter hours, in order', () => {
    const options = timeOptions('07:10')
    expect(options).toHaveLength(97)
    expect(options.slice(28, 31)).toEqual(['07:00', '07:10', '07:15'])
  })
})
