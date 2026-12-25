import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { izracunajMape, MN, okreniNebo, pola, RAVNI, zaklonOd } from './mape.ts'
import { kutije, okviri, sobaOd, sunceZa } from './prostor.ts'
import type { Nebo } from './svjetlo.ts'

const M = new URL('../../izrada/proba-svjetla/mjereno/', import.meta.url)
const b = fs.readFileSync(new URL('nebo.bin', M))
const ns = JSON.parse(fs.readFileSync(new URL('nebo-sunce.json', M), 'utf8'))
const nebo: Nebo = {
  slika: Float32Array.from(new Float16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))),
  sunce: { ka: ns.ka, jacina: ns.E },
}
const boje = { zid: [0.735, 0.715, 0.68], plafon: [0.8, 0.79, 0.77], pod: [0.357, 0.258, 0.197] } as const

describe('slojevi svjetla', () => {
  const racunaj = (k: Kuhinja, sa = true) => {
    const soba = sobaOd(k, boje)
    const sunce = sunceZa(soba, 7, [1, 0.86, 0.7])
    const O = okviri(k)
    const m = izracunajMape({
      soba,
      nebo: okreniNebo(nebo, sunce.ka),
      sunce,
      okviri: O,
      kutije: sa ? kutije(k, O) : [],
      boja: [0.2, 0.2, 0.2],
    })
    const f = new Float16Array(m.nizovi.buffer)
    const prosjek = (i: number, r: (typeof RAVNI)[number]) => {
      const od = (i * RAVNI.length + RAVNI.indexOf(r)) * MN.w * MN.h * 4
      let s = 0
      for (let q = 0; q < MN.w * MN.h; q++) s += f[od + q * 4 + 1] as number
      return s / MN.w / MN.h
    }
    return { O, f, prosjek }
  }
  it('svih šest kuhinja: vrijednosti su konačne i nijedan niz nije u mraku', () => {
    for (const { id, kuhinja } of kuhinje) {
      const { O, f, prosjek } = racunaj(kuhinja)
      expect(
        f.every((v) => Number.isFinite(v) && v >= 0),
        id,
      ).toBe(true)
      // najtamniji front u Blender renderu (U kuhinja, niz pod jedinim prozorom) ima 0,036–0,057 po jutarnjem svjetlu
      for (const i of O.keys()) expect(prosjek(i, 'front'), `${id} ${i}`).toBeGreaterThan(0.025)
    }
  }, 60000)
  it('viseći zaklanjaju zid i radnu ploču ispod sebe', () => {
    const k = kuhinje[0]?.kuhinja as Kuhinja
    const [sa, bez] = [racunaj(k), racunaj(k, false)]
    for (const r of ['zid', 'ploca'] as const) {
      expect(sa.prosjek(0, r)).toBeLessThan(bez.prosjek(0, r) * 0.8)
      expect(sa.prosjek(0, r)).toBeGreaterThan(bez.prosjek(0, r) * 0.2)
    }
  }, 30000)
  it('kutija zaklanja samo ono što je iza nje', () => {
    const z = zaklonOd([[1, 2, 0, 1, 0, 1]])
    expect(z(0, 0.5, 0.5, 1, 0, 0, 5)).toBeLessThan(1)
    expect(z(0, 0.5, 0.5, 1, 0, 0, 0.8)).toBe(1)
    expect(z(0, 0.5, 0.5, -1, 0, 0, 5)).toBe(1)
  })
  it('zapis u pola preciznosti čuva vrijednost', () => {
    const u = new Uint16Array([0.01, 1, 3.7, 6.4].map(pola))
    for (const [i, v] of [0.01, 1, 3.7, 6.4].entries()) expect(new Float16Array(u.buffer)[i]).toBeCloseTo(v, 2)
  })
})
