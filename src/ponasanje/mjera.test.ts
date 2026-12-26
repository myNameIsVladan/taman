import { describe, expect, it } from 'vitest'
import { uCentimetre, uEvre } from './mjera.ts'

describe('upis mjere', () => {
  it('prima metre, centimetre i milimetre', () => {
    for (const [s, cm] of [
      ['4,2', 420],
      ['4.20', 420],
      ['3,5 m', 350],
      ['3 m', 300],
      ['3m', 300],
      ['420', 420],
      ['420 cm', 420],
      ['4200 mm', 420],
      ['417,4', 417],
      ['4', 4],
    ] as const)
      expect(uCentimetre(s), s).toBe(cm)
    expect(uCentimetre('4', true)).toBe(400)
    expect(uCentimetre('60', true)).toBe(60)
  })
  it('ono što nije mjera se ne pogađa', () => {
    for (const s of ['', 'abc', '4,2,1', '-3', '4 2']) expect(uCentimetre(s)).toBeNaN()
  })
  it('evri', () => {
    for (const [s, e] of [
      ['5000', 5000],
      ['5.000 €', 5000],
      ['5,000', 5000],
      ['5 000', 5000],
      ['5000,00', 5000],
      ['€12.500', 12500],
    ] as const)
      expect(uEvre(s), s).toBe(e)
    expect(uEvre('ne znam')).toBeNaN()
  })
})
