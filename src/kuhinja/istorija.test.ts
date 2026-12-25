import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { Istorija } from './istorija.ts'
import type { Kuhinja } from './model.ts'

const a = kuhinje[0]?.kuhinja as Kuhinja
const uz = (led: boolean, ploca: string): Kuhinja => ({ ...a, izbor: { ...a.izbor, led, ploca } })
const ostava = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('istorija', () => {
  it('vrati i ponovi, a jedno povlačenje je jedan korak', () => {
    const i = new Istorija(a, null)
    i.promijeni(uz(true, 'dekor'))
    i.promijeni(uz(true, 'tamni'), 'linija')
    i.promijeni(uz(true, 'travertin'), 'linija')
    expect(i.vrati()?.izbor.ploca).toBe('dekor')
    expect(i.ponovi()?.izbor.ploca).toBe('travertin')
    i.vrati()
    i.promijeni(uz(false, 'dekor'))
    expect(i.ponovi()).toBeNull()
  })
  it('pamti do 50 koraka', () => {
    const i = new Istorija(a, null)
    for (let n = 0; n < 70; n++) i.promijeni(uz(n % 2 === 0, 'dekor'))
    let v = 0
    while (i.vrati()) v++
    expect(v).toBe(50)
  })
  it('kuhinja se nastavlja iz uređaja, a bez čuvanja sve radi', () => {
    const o = ostava()
    new Istorija(a, o).promijeni(uz(true, 'tamni'))
    expect(Istorija.sacuvana(o)?.izbor.ploca).toBe('tamni')
    const zabranjeno = {
      getItem: () => {
        throw new Error('ne')
      },
      setItem: () => {
        throw new Error('ne')
      },
    }
    const i = new Istorija(a, zabranjeno)
    i.promijeni(uz(true, 'tamni'))
    expect(i.sada.izbor.ploca).toBe('tamni')
    expect(Istorija.sacuvana(zabranjeno)).toBeNull()
  })
})
