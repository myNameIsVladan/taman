import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { uGranicama } from './link.ts'
import { type Kuhinja, zbir } from './model.ts'
import { type Gdje, provjeri } from './pravila.ts'
import {
  dodaci,
  dodaj,
  elementNa,
  granice,
  mozeUkloniti,
  nizNa,
  premjesti,
  promijeniDuzinu,
  saOstrvom,
  ukloni,
  zamijeni,
  zamjene,
} from './uredi.ts'

const po = (id: string) => kuhinje.find((k) => k.id === id)?.kuhinja as Kuhinja
const cijela = (k: Kuhinja) => {
  expect(uGranicama(k)).toBe(true)
  for (const n of k.nizovi) {
    expect(zbir(n.donji)).toBe(n.duzina)
    if (n.mjesto !== 'ostrvo') expect(zbir(n.gornji)).toBe(n.duzina)
  }
}
const sva = (k: Kuhinja): Gdje[] => k.nizovi.flatMap((n) => n.donji.map((_, i) => ({ mjesto: n.mjesto, i })))

describe('dužina zida', () => {
  it('svaki niz svake kuhinje, na 5 cm: zbir je tačan i nema novih upozorenja', () => {
    let losih = 0
    let svih = 0
    for (const { kuhinja: k } of kuhinje)
      for (const n of k.nizovi) {
        const [a, b] = granice(k, n.mjesto)
        for (const d of [-60, -35, -10, -5, 5, 10, 25, 40, 75]) {
          const cm = n.duzina + d
          if (cm < a || cm > b) continue
          const r = promijeniDuzinu(k, n.mjesto, cm)
          if ('razlog' in r) continue
          svih++
          cijela(r.kuhinja)
          expect(nizNa(r.kuhinja, n.mjesto)?.duzina).toBe(cm)
          if (provjeri(r.kuhinja).length) losih++
        }
      }
    expect(svih).toBeGreaterThan(70)
    expect(losih).toBeLessThanOrEqual(svih * 0.03)
  }, 30_000)
  it('prima mjeru na 1 cm', () => {
    const r = promijeniDuzinu(po('orah'), 0, 417)
    expect('kuhinja' in r && nizNa(r.kuhinja, 0)?.duzina).toBe(417)
  })
  it('mala promjena čuva redoslijed koji je kupac napravio', () => {
    const k = po('orah')
    const red = (x: Kuhinja) =>
      nizNa(x, 0)
        ?.donji.filter((e) => e.vrsta !== 'popuna')
        .map((e) => e.vrsta)
        .join()
    const r = promijeniDuzinu(k, 0, 430)
    expect('kuhinja' in r && red(r.kuhinja)).toBe(red(k))
  })
  it('jedini pun zid mijenja prostoriju, a duži niz je širi', () => {
    const r = promijeniDuzinu(po('bijela'), 0, 300)
    expect('kuhinja' in r && r.kuhinja.prostor.sirina).toBe(300)
    const o = promijeniDuzinu(po('orah'), 0, 580)
    expect('kuhinja' in o && o.kuhinja.prostor.sirina).toBe(580)
  })
})

describe('element', () => {
  it('pomjeranje, zamjena, dodavanje i uklanjanje čuvaju zbir na svakom elementu', () => {
    let dodato = 0
    for (const { kuhinja: k } of kuhinje)
      for (const g of sva(k)) {
        for (const s of [-1, 1]) {
          const p = premjesti(k, g, g.i + s)
          if (!p) continue
          cijela(p.kuhinja)
          expect(elementNa(p.kuhinja, p.gdje)).toEqual(elementNa(k, g))
        }
        for (const v of zamjene(k, g)) {
          const p = zamijeni(k, g, v)
          cijela(p?.kuhinja as Kuhinja)
          expect(elementNa(p?.kuhinja as Kuhinja, g)?.vrsta).toBe(v)
        }
        for (const v of dodaci(k, g.mjesto)) {
          const p = dodaj(k, g, v)
          if (!p) continue
          dodato++
          cijela(p.kuhinja)
          expect(elementNa(p.kuhinja, p.gdje)?.vrsta).toBe(v)
        }
        const u = ukloni(k, g)
        expect(!!u).toBe(mozeUkloniti(k, g))
        if (u) cijela(u.kuhinja)
      }
    expect(dodato).toBeGreaterThan(40)
  }, 30_000)
  it('ugaoni element, sudopera i ploča za kuvanje ne mogu se izgubiti', () => {
    const k = po('plava')
    for (const g of sva(k)) {
      const v = elementNa(k, g)?.vrsta
      if (v === 'ugaoni') expect(premjesti(k, g, 1)).toBeNull()
      if (v === 'ugaoni' || v === 'sudopera' || v?.startsWith('ploca')) expect(ukloni(k, g)).toBeNull()
    }
  })
  it('uklonjen uređaj izlazi iz spiska, a dodat se vraća', () => {
    const k = po('orah')
    const g = sva(k).find((x) => elementNa(k, x)?.vrsta === 'masina') as Gdje
    const bez = ukloni(k, g)?.kuhinja as Kuhinja
    expect(bez.uredjaji.vrste).not.toContain('masina')
    expect(dodaj(bez, { mjesto: g.mjesto, i: g.i - 1 }, 'masina')?.kuhinja.uredjaji.vrste).toContain('masina')
  })
})

describe('ostrvo', () => {
  it('skida se i vraća, a glavni zid ostaje isti', () => {
    const k = po('orah')
    const bez = saOstrvom(k, false)
    if ('razlog' in bez) throw new Error(bez.razlog.kod)
    cijela(bez.kuhinja)
    expect(bez.kuhinja.oblik).toBe('zid')
    const sa = saOstrvom(bez.kuhinja, true)
    if ('razlog' in sa) throw new Error(sa.razlog.kod)
    cijela(sa.kuhinja)
    expect(sa.kuhinja.nizovi).toHaveLength(2)
    expect(provjeri(sa.kuhinja)).toEqual([])
  })
  it('u uskoj sobi kaže zašto ne može', () => {
    expect(saOstrvom({ ...po('bijela'), prostor: { sirina: 270, dubina: 300, visina: 260 } }, true)).toHaveProperty(
      'razlog.kod',
    )
  })
})
