import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { cijena, razlike } from './cijena.ts'
import type { Kuhinja } from './model.ts'
import { spisak } from './spisak.ts'

const uz = (k: Kuhinja, x: Partial<Kuhinja['izbor']>): Kuhinja => ({ ...k, izbor: { ...k.izbor, ...x } })
const orah = kuhinje.find((k) => k.id === 'orah')?.kuhinja as Kuhinja
const glavna: Kuhinja = { ...orah, uredjaji: { ...orah.uredjaji, uCijeni: true } }

describe('cijena', () => {
  it('stavke daju zbir, a uređaji su poseban red koji se isključuje', () => {
    const c = cijena(glavna)
    expect(c.stavke.map((s) => s.kod)).toEqual(['elementi', 'ploca', 'oprema', 'montaza'])
    expect(c.stavke.reduce((s, x) => s + x.iznos, 0)).toBeCloseTo(c.bezUredjaja, 5)
    const bez = cijena({ ...glavna, uredjaji: { ...glavna.uredjaji, uCijeni: false } })
    expect(bez.uredjaji).toBe(c.uredjaji)
    expect(c.ukupno - bez.ukupno).toBeCloseTo(c.uredjaji, 5)
    expect(bez.ukupno).toBeCloseTo(c.bezUredjaja, 5)
  })
  it('raspon je 10% ispod i iznad, zaokružen na 50 €', () => {
    const c = cijena(glavna)
    expect([c.od % 50, c.do % 50]).toEqual([0, 0])
    expect(Math.abs(c.od - c.ukupno * 0.9)).toBeLessThanOrEqual(25)
    expect(Math.abs(c.do - c.ukupno * 1.1)).toBeLessThanOrEqual(25)
  })
  it('tri najveće razlike su iz različitih izbora i tačne su kad se primijene', () => {
    const r = razlike(glavna)
    expect(r).toHaveLength(3)
    expect(new Set(r.map((x) => x.polje)).size).toBe(3)
    for (const x of r) {
      const nova = cijena(x.kuhinja).ukupno - cijena(glavna).ukupno
      expect(Math.abs(nova - x.iznos)).toBeLessThanOrEqual(25)
    }
    expect(Math.abs(r[0]?.iznos ?? 0)).toBeGreaterThanOrEqual(Math.abs(r[2]?.iznos ?? 0))
  })
  it('skuplji materijal diže cijenu, a duži zid nije jeftiniji', () => {
    expect(cijena(uz(glavna, { boja: 'kreda', bojaGore: 'kreda' })).ukupno).toBeLessThan(cijena(glavna).ukupno)
    expect(cijena(uz(glavna, { ploca: 'dekor' })).ukupno).toBeLessThan(cijena(glavna).ukupno)
  })
  it('spisak ima svaki element, a popuna se vidi', () => {
    const s = spisak(glavna)
    const n = glavna.nizovi.reduce(
      (a, x) => a + [...x.donji, ...x.gornji].filter((e) => e.vrsta !== 'praznina').length,
      0,
    )
    expect(s.reduce((a, x) => a + x.komada, 0)).toBe(n)
  })
})
