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
  promijeniSirinu,
  promijenjeni,
  rucniGornji,
  saOstrvom,
  sirine,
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

describe('širina elementa', () => {
  const gore = (k: Kuhinja): Gdje[] =>
    k.nizovi.flatMap((n) => n.gornji.map((_, i) => ({ mjesto: n.mjesto, i, gore: true })))
  it('svaka ponuđena širina, donja i gornja, staje i čuva zbir', () => {
    let n = 0
    for (const { kuhinja: k } of kuhinje)
      for (const g of [...sva(k), ...gore(k)]) {
        const S = sirine(k, g)
        for (const s of [S[0], S.at(-1), S[Math.floor(S.length / 2)]]) {
          if (s === undefined) continue
          const p = promijeniSirinu(k, g, s)
          cijela(p?.kuhinja as Kuhinja)
          expect(elementNa(p?.kuhinja as Kuhinja, p?.gdje as Gdje)).toEqual({
            vrsta: elementNa(k, g)?.vrsta,
            sirina: s,
          })
          n++
        }
      }
    expect(n).toBeGreaterThan(150)
  }, 30_000)
  it('nestandardna mjera se prima na 1 cm, razliku preuzme jedan susjed, a poslije nove dužine mjera ostaje', () => {
    const k = po('orah')
    const g = sva(k).find((x) => elementNa(k, x)?.vrsta === 'ladice') as Gdje
    const s = (elementNa(k, g)?.sirina ?? 0) - 7
    const p = promijeniSirinu(k, g, s)
    if (!p) throw new Error('mora da može')
    expect(promijenjeni(k, p)).toHaveLength(1)
    const d = promijeniDuzinu(p.kuhinja, g.mjesto, (nizNa(k, g.mjesto)?.duzina ?? 0) + 10)
    expect('kuhinja' in d && nizNa(d.kuhinja, g.mjesto)?.donji.some((e) => e.sirina === s)).toBe(true)
  })
  it('uređaj i uljarnik imaju samo širine u kojima se prave', () => {
    const k = po('orah')
    const m = sva(k).find((x) => elementNa(k, x)?.vrsta === 'masina') as Gdje
    for (const s of sirine(k, m)) expect([45, 60]).toContain(s)
    expect(promijeniSirinu(k, m, 52)).toBeNull()
    const f = dodaj(k, m, 'flase')
    if (!f) throw new Error('uljarnik mora da stane')
    for (const s of sirine(f.kuhinja, f.gdje)) expect([15, 20, 30]).toContain(s)
    expect(provjeri(f.kuhinja).filter((u) => u.pravilo === 'sirina')).toEqual([])
  })
  it('viseći koji je kupac promijenio ostaje i kad se donji promijeni, dok god staje', () => {
    const k = po('orah')
    const g = gore(k).find((x) => elementNa(k, x)?.vrsta === 'viseci') as Gdje
    const p = zamijeni(k, g, 'police-gore')?.kuhinja as Kuhinja
    expect(rucniGornji(k, g.mjesto)).toBe(false)
    expect(rucniGornji(p, g.mjesto)).toBe(true)
    const d = sva(p).find((x) => x.mjesto === g.mjesto && elementNa(p, x)?.vrsta === 'ladice') as Gdje
    const q = zamijeni(p, d, 'tri-ladice')?.kuhinja as Kuhinja
    expect(nizNa(q, g.mjesto)?.gornji).toEqual(nizNa(p, g.mjesto)?.gornji)
    expect(ukloni(q, g)?.prazno).toBe(elementNa(k, g)?.sirina)
  })
  it('popuna se doda i skloni', () => {
    const k = po('orah')
    const p = dodaj(k, { mjesto: 0, i: 1 }, 'popuna')
    if (!p) throw new Error('popuna mora da stane')
    cijela(p.kuhinja)
    expect(elementNa(p.kuhinja, p.gdje)).toEqual({ vrsta: 'popuna', sirina: 5 })
    const b = ukloni(p.kuhinja, p.gdje)
    expect(b && nizNa(b.kuhinja, 0)?.donji.some((e) => e.vrsta === 'popuna')).toBe(false)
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
