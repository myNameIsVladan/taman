import { describe, expect, it } from 'vitest'
import { izrada as I } from '../firma/izrada.ts'
import { kuhinje } from '../firma/kuhinje/index.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { nasumicanZahtjev } from '../kuhinja/proba.ts'
import { slozi } from '../kuhinja/raspored/oblici.ts'
import { promijeniSirinu, sirine, zamijeni, zamjene } from '../kuhinja/uredi.ts'
import { type Dio, frontovi, izracunaj, krojna, sviOkovi } from './izrada.ts'
import { LIST_H, LIST_W } from './list.ts'
import { listoviZaMajstora } from './majstor.ts'

const sve = (): Kuhinja[] => {
  const r: Kuhinja[] = kuhinje.map((k) => k.kuhinja)
  for (let s = 1; r.length < 100; s++) {
    const x = slozi(nasumicanZahtjev(s))
    if ('kuhinja' in x) r.push(x.kuhinja)
  }
  // i kuhinje u kojima je kupac mijenjao širine i vrste elemenata
  const mijenjane = r.slice(0, 40).map((k, n) => {
    let q = k
    for (const [m, z] of k.nizovi.entries())
      for (let i = 0; i < z.donji.length; i++) {
        const g = { mjesto: z.mjesto, i }
        const vrste = zamjene(q, g)
        const v = vrste[(n * 7 + i + m) % Math.max(1, vrste.length)]
        if (v && i % 2) q = zamijeni(q, g, v)?.kuhinja ?? q
        const s = sirine(q, g)
        const w = s[(n * 5 + i * 3) % Math.max(1, s.length)]
        if (w) q = promijeniSirinu(q, g, w)?.kuhinja ?? q
      }
    return q
  })
  return [...r, ...mijenjane]
}
const povrsina = (d: Dio[]) => d.reduce((s, x) => s + x.a * x.b * x.kom, 0)

describe('izrada', () => {
  const K = sve()
  it('mjere dijelova slijede iz mjera elementa', () => {
    for (const k of K)
      for (const p of izracunaj(k).pozicije) {
        const kako = `${p.oznaka} ${p.vrsta} ${p.sirina}`
        for (const d of p.dijelovi) {
          for (const v of [d.a, d.b, d.d, d.kom])
            expect(Number.isInteger(v) && v > 0, `${kako} ${d.ime} ${v}`).toBe(true)
          expect(Math.max(d.a, d.b), `${kako} ${d.ime}`).toBeLessThanOrEqual(Math.max(p.visina, p.sirina, p.dubina))
        }
        const dno = p.dijelovi.find((d) => d.ime === 'dno')
        // ugaoni ima jedan bok i leđa na svakom kraju, a donji stoji i odmaknut od oba zida
        const ugao = p.sirina - (p.gore ? 0 : I.izaDonjih) - I.iverica - I.ledja
        if (dno) expect(dno.a, kako).toBe(p.vrsta === 'ugaoni' ? ugao : p.sirina - 2 * I.iverica)
        if (dno)
          expect(
            p.dijelovi.filter((d) => d.ime === 'bok').reduce((s, d) => s + d.kom, 0),
            kako,
          ).toBe(2)
        expect(p.x1 - p.x0, kako).toBe(p.sirina)
      }
  })

  it('frontovi pokrivaju element: širine i razmaci daju njegovu širinu', () => {
    for (const k of K)
      for (const p of izracunaj(k).pozicije) {
        if (p.vrsta === 'ugaoni' || p.vrsta === 'popuna') continue
        const krila = p.fronti.filter((f) => f.tip === 'lijevo' || f.tip === 'desno')
        for (const v of new Set(krila.map((f) => f.visina))) {
          const zbir = krila.filter((f) => f.visina === v).reduce((s, f) => s + f.sirina + 3, 0)
          // uz žlijeb između dva visoka front je uži za hvat
          expect(zbir, `${p.oznaka} ${p.vrsta} ${p.sirina}`).toBeLessThanOrEqual(p.sirina)
          expect(zbir, `${p.oznaka} ${p.vrsta} ${p.sirina}`).toBeGreaterThanOrEqual(p.sirina - 32)
        }
        for (const f of p.fronti) expect(f.sirina).toBeLessThan(p.sirina)
      }
  })

  it('krojna lista, frontovi i okov sabiraju tačno ono što stoji uz elemente', () => {
    for (const k of K) {
      const x = izracunaj(k)
      const dijelovi = [...x.pozicije.flatMap((p) => p.dijelovi), ...x.zajednicki.map((z) => z.dio)]
      expect(povrsina(krojna(x))).toBe(povrsina(dijelovi))
      const f = x.pozicije.flatMap((p) => p.fronti)
      expect(frontovi(x).reduce((s, q) => s + q.kom, 0)).toBe(f.length)
      const sarki = f.reduce((s, q) => s + q.sarke, 0)
      expect(sviOkovi(x).find((o) => o.ime === 'sarka')?.kom ?? 0).toBe(sarki)
    }
  })

  it('izrezi su unutar ploče i ne dodiruju se, a priključci iza svog elementa', () => {
    for (const k of K) {
      const x = izracunaj(k)
      for (const p of x.ploce) {
        const z = p.izrezi.map((q) => [q.x - q.sirina / 2, q.x + q.sirina / 2] as const).sort((a, b) => a[0] - b[0])
        for (const [i, q] of z.entries()) {
          expect(q[0], p.oznaka).toBeGreaterThan(i ? (z[i - 1]?.[1] ?? 0) : 0)
          expect(q[1], p.oznaka).toBeLessThan(p.duzina)
        }
      }
      for (const q of x.prikljucci) {
        const p = x.pozicije.find((e) => e.oznaka === q.oznaka)
        expect(p && q.x > p.x0 && q.x < p.x1, `${q.oznaka} ${q.sta}`).toBe(true)
      }
      const oznake = x.pozicije.map((p) => p.oznaka)
      expect(new Set(oznake).size).toBe(oznake.length)
    }
  })

  it('na listovima za majstora je svaki element, i sve ostaje na papiru', () => {
    for (const [n, k] of K.filter((_, i) => i % 3 === 0).entries()) {
      const L = listoviZaMajstora(k, { j: n % 2 ? 'en' : 'me', datum: '1. 1. 2027.' })
      const T = L.flatMap((l) => [...l.svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)])
      for (const l of L) expect(l.svg).not.toMatch(/NaN|undefined|Infinity|\{\w+\}/)
      for (const [, o = '', s] of T) {
        if (/rotate/.test(o)) continue
        expect(Number(/ y="([\d.-]+)"/.exec(o)?.[1]), s).toBeLessThanOrEqual(LIST_H - 40)
        expect(Number(/ x="([\d.-]+)"/.exec(o)?.[1]), s).toBeLessThanOrEqual(LIST_W)
      }
      const tekst = T.map((t) => t[2]).join(' | ')
      for (const p of izracunaj(k).pozicije) expect(tekst).toMatch(new RegExp(`\\b${p.oznaka}\\b`))
    }
  }, 30_000)
})
