import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { staJos, ustede } from './budzet.ts'
import { cijena, na50 } from './cijena.ts'
import { uGranicama } from './link.ts'
import { provjeri } from './pravila.ts'

describe('budžet', () => {
  it('kad kaže da staje, stvarno staje, zbir je tačan i nema novih upozorenja', () => {
    let uspjelo = 0
    for (const { kuhinja: k } of kuhinje)
      for (const dio of [0.95, 0.85, 0.7, 0.55, 0.4]) {
        const c = cijena(k)
        const b = na50(c.do * dio)
        const u = ustede(k, b)
        expect(uGranicama(u.kuhinja)).toBe(true)
        expect(cijena(u.kuhinja).do <= b).toBe(u.staje)
        expect(u.koraci.length).toBeGreaterThan(0)
        expect(new Set(u.koraci.map((x) => x.polje)).size).toBe(u.koraci.length)
        for (const x of u.koraci) expect(x.iznos).toBeLessThan(0)
        const zbir = u.koraci.reduce((s, x) => s + x.iznos, 0)
        expect(Math.abs(zbir - (cijena(u.kuhinja).ukupno - c.ukupno))).toBeLessThanOrEqual(25 * u.koraci.length)
        expect(provjeri(u.kuhinja).length).toBeLessThanOrEqual(provjeri(k).length)
        if (u.staje) uspjelo++
      }
    expect(uspjelo).toBeGreaterThan(18)
  })
  it('malu razliku rješava jednom izmjenom, a kad već staje ne dira ništa', () => {
    const k = kuhinje[0].kuhinja
    expect(ustede(k, cijena(k).do - 100).koraci).toHaveLength(1)
    expect(ustede(k, cijena(k).do)).toEqual({ koraci: [], kuhinja: k, staje: true })
  })
  it('premali budžet kaže da ne staje', () => {
    expect(ustede(kuhinje[0].kuhinja, 500).staje).toBe(false)
  })
  it('poboljšanja ostaju u budžetu', () => {
    for (const { kuhinja: k } of kuhinje) {
      const b = cijena(k).do + 800
      for (const x of staJos(k, b)) {
        expect(x.iznos).toBeGreaterThan(0)
        expect(cijena(x.kuhinja).do).toBeLessThanOrEqual(b)
      }
      expect(staJos(k, cijena(k).do)).toEqual([])
    }
  })
})
