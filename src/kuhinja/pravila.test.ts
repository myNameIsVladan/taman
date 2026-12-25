import { describe, expect, it } from 'vitest'
import { ispravi } from './ispravke.ts'
import type { Donji, Kuhinja, Niz, Otvor } from './model.ts'
import { zbir } from './model.ts'
import { type Pravilo, provjeri } from './pravila.ts'
import { IZBOR, kocka, nasumicanZahtjev, SVI } from './proba.ts'
import { gornjiZa } from './raspored/niz.ts'
import { slozi } from './raspored/oblici.ts'

const d = (t: string): Donji[] =>
  t.split(' ').map((x) => {
    const [vrsta, s] = x.split(':')
    return { vrsta, sirina: Number(s) } as Donji
  })
const kuh = (nizovi: Omit<Niz, 'gornji' | 'duzina'>[], x: Partial<Kuhinja> = {}): Kuhinja => {
  const k: Kuhinja = {
    oblik: 'zid',
    prostor: { sirina: 600, dubina: 420, visina: 262 },
    otvori: [],
    voda: { zid: 0, od: 100 },
    struja: { zid: 0, od: 200 },
    izbor: IZBOR,
    uredjaji: SVI,
    polazna: null,
    nizovi: [],
    ...x,
  }
  k.nizovi = nizovi.map((n) => ({ ...n, duzina: zbir(n.donji), gornji: [] }))
  for (const n of k.nizovi) n.gornji = gornjiZa(k, n)
  return k
}
const koja = (k: Kuhinja) => [...new Set(provjeri(k).map((u) => u.pravilo))]
const dobar = 'frizider:60 ladice:60 masina:60 sudopera:80 ladice:60 ploca:60 ladice:60'
const ugao = (a: string, b: string) =>
  kuh(
    [
      { mjesto: 0, pocetak: 90, donji: d(a) },
      { mjesto: 1, pocetak: 90, donji: d(b) },
    ],
    { oblik: 'L' },
  )
const uz0 = 'frizider:60 ladice:60 masina:60 sudopera:80 ladice:60'
const prozor: Otvor = { vrsta: 'prozor', zid: 0, od: 100, sirina: 60, parapet: 100, visina: 120 }

const slucajevi: Record<Pravilo, { dobro: Kuhinja; lose: Kuhinja }> = {
  sudar: {
    dobro: ugao(`${uz0} vrata:60 vrata:40 ugaoni:90`, 'vrata:45 ploca:60 ladice:60'),
    lose: ugao(`${uz0} vrata:40 ladice:60 ugaoni:90`, 'ladice:60 ploca:60 ladice:60'),
  },
  prolaz: {
    dobro: kuh(
      [
        { mjesto: 0, pocetak: 0, donji: d(dobar) },
        { mjesto: 'ostrvo', pocetak: 100, odmak: 170, donji: d('ladice:90 ladice:90') },
      ],
      { oblik: 'ostrvo' },
    ),
    lose: kuh(
      [
        { mjesto: 0, pocetak: 0, donji: d(dobar) },
        { mjesto: 'ostrvo', pocetak: 100, odmak: 150, donji: d('ladice:90 ladice:90') },
      ],
      { oblik: 'ostrvo' },
    ),
  },
  'radni-prostor': {
    dobro: kuh([{ mjesto: 0, pocetak: 0, donji: d(dobar) }]),
    lose: kuh([
      { mjesto: 0, pocetak: 0, donji: d('frizider:60 ladice:60 masina:60 sudopera:80 vrata:30 ploca:60 ladice:60') },
    ]),
  },
  'ploca-uz': {
    dobro: kuh([{ mjesto: 0, pocetak: 0, donji: d(dobar) }]),
    lose: kuh([{ mjesto: 0, pocetak: 0, donji: d('frizider:60 ploca:60 ladice:60 masina:60 sudopera:80 ladice:60') }]),
  },
  masina: {
    dobro: kuh([{ mjesto: 0, pocetak: 0, donji: d(dobar) }]),
    lose: kuh([
      { mjesto: 0, pocetak: 0, donji: d('frizider:60 masina:60 ladice:60 sudopera:80 ladice:60 ploca:60 ladice:60') },
    ]),
  },
  sirina: {
    dobro: kuh([{ mjesto: 0, pocetak: 0, donji: d(`${dobar} popuna:7`) }]),
    lose: kuh([{ mjesto: 0, pocetak: 0, donji: d(`${dobar} ladice:55`) }]),
  },
  otvor: {
    dobro: kuh([{ mjesto: 0, pocetak: 0, donji: d(dobar) }], { otvori: [prozor] }),
    lose: kuh([{ mjesto: 0, pocetak: 0, donji: d(dobar) }], { otvori: [{ ...prozor, od: 20 }] }),
  },
}

describe('pravila kuhinje', () => {
  for (const [p, { dobro, lose }] of Object.entries(slucajevi)) {
    it(`${p}: ispravan raspored prolazi, pogrešan se prijavi`, () => {
      expect(provjeri(dobro)).toEqual([])
      expect(koja(lose)).toEqual([p])
    })
    it(`${p}: „Ispravi“ ukloni grešku bez nove`, () => {
      const u = provjeri(lose)[0]
      if (!u) throw new Error('nema upozorenja')
      const r = ispravi(lose, u)
      if (!r) throw new Error('nema ispravke')
      expect(provjeri(r.kuhinja).length).toBeLessThan(provjeri(lose).length)
      expect(r.promjene.length).toBeGreaterThan(0)
      for (const n of r.kuhinja.nizovi) expect(zbir(n.donji)).toBe(n.duzina)
    })
  }

  it('nasumične greške: nijedna ispravka ne pravi novu', () => {
    let gresaka = 0
    let ispravljeno = 0
    for (let s = 1; s <= 160; s++) {
      const r = slozi(nasumicanZahtjev(s))
      if ('razlog' in r) continue
      const c = kocka(s * 31)
      const k = structuredClone(r.kuhinja)
      const n = k.nizovi[Math.floor(c() * k.nizovi.length)] as Niz
      const smije = n.donji.flatMap((e, i) => (e.vrsta === 'ugaoni' ? [] : [i]))
      const [a, b] = [0, 0].map(() => smije[Math.floor(c() * smije.length)] as number) as [number, number]
      const t = n.donji[a] as Donji
      n.donji[a] = n.donji[b] as Donji
      n.donji[b] = t
      n.gornji = gornjiZa(k, n)
      const prije = provjeri(k)
      for (const u of prije) {
        gresaka++
        const i = ispravi(k, u)
        if (!i) continue
        ispravljeno++
        const poslije = provjeri(i.kuhinja)
        const broj = (l: typeof prije, p: string) => l.filter((x) => x.pravilo === p).length
        for (const x of poslije)
          expect(broj(poslije, x.pravilo), `sjeme ${s}`).toBeLessThanOrEqual(broj(prije, x.pravilo))
        expect(poslije.length).toBeLessThan(prije.length)
      }
    }
    expect(gresaka).toBeGreaterThan(40)
    expect(ispravljeno / gresaka).toBeGreaterThan(0.9)
  })
})
