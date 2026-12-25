import { describe, expect, it } from 'vitest'
import { izracunajSvjetlo, type Nebo, type Otvor, type Soba } from './svjetlo.ts'

const bez = { ka: [0, 1, 0], jacina: [0, 0, 0] } as const
const nebo: Nebo = { slika: new Float32Array(64 * 32 * 3).fill(1), sunce: bez }
const prozor: Otvor = { zid: 'lijevi', od: 1, sirina: 1.2, parapet: 0.9, visina: 1.3, polja: 1 }
const soba = (otvori: Otvor[], x: Partial<Soba> = {}): Soba => ({
  w: 3,
  d: 3.2,
  h: 2.6,
  otvori,
  boje: { zid: [0.7, 0.7, 0.7], plafon: [0.8, 0.8, 0.8], pod: [0.3, 0.3, 0.3] },
  ...x,
})
const na = (s: Soba, p: [number, number, number], n: [number, number, number] = [0, 0, 1]) =>
  izracunajSvjetlo(s, nebo, bez).jacina(p, n)[0] as number

describe('svjetlo sobe', () => {
  it('bez otvora je mrak', () => expect(na(soba([]), [1.5, 1.2, 0.02])).toBe(0))
  it('bliže prozoru je svjetlije, a širi prozor daje više svjetla', () => {
    const s = soba([prozor])
    // na podu, pravo ispred prozora; ugao uz sam prozor je tamniji i u stvarnosti
    expect(na(s, [1, 0.01, 1.6], [0, 1, 0])).toBeGreaterThan(na(s, [2.7, 0.01, 1.6], [0, 1, 0]))
    expect(na(soba([{ ...prozor, sirina: 1.8 }]), [2, 1.2, 0.02])).toBeGreaterThan(na(s, [2, 1.2, 0.02]))
  })
  it('lijevi i desni prozor daju isto svjetlo u ogledalu', () => {
    const l = na(soba([prozor]), [0.8, 1, 0.02])
    const d = na(soba([{ ...prozor, zid: 'desni' }]), [2.2, 1, 0.02])
    expect(d / l).toBeCloseTo(1, 2)
  })
  it('zatvorena soba ne pravi svjetlo: odbijeno je manje od primljenog', () => {
    const { polja, B } = izracunajSvjetlo(soba([prozor]), nebo, bez)
    const odbijeno = polja.reduce(
      (s, p, i) => s + p.p * (1 - (p.boja[0] || 0.7)) * ((B[0][i] ?? 0) / (p.boja[0] || 1)),
      0,
    )
    // najviše što uđe: pun prozor puta π (jednako nebo jačine 1)
    expect(odbijeno).toBeGreaterThan(0)
    expect(odbijeno).toBeLessThan(prozor.sirina * prozor.visina * Math.PI)
  })
  it('svjetlo ne raste kad se polja usitne', () => {
    const j = (g: number) =>
      izracunajSvjetlo(soba([prozor]), nebo, bez, g).jacina([1.5, 1.2, 0.6], [0, 0, 1])[0] as number
    expect(j(0.3) / j(0.42)).toBeGreaterThan(0.95)
    expect(j(0.3) / j(0.42)).toBeLessThan(1.05)
  })
})
