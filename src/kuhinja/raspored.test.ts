import { describe, expect, it } from 'vitest'
import { duzinaZida, type Kuhinja, OBLICI, polozaji, preklapa, zbir } from './model.ts'
import { provjeri } from './pravila.ts'
import { IZBOR, nasumicanZahtjev, SVI } from './proba.ts'
import { slozi, staje, type Zahtjev } from './raspored/oblici.ts'

const zahtjev = (x: Partial<Zahtjev> = {}): Zahtjev => ({
  oblik: 'zid',
  prostor: { sirina: 420, dubina: 500, visina: 262 },
  otvori: [],
  voda: { zid: 0, od: 150 },
  struja: { zid: 0, od: 260 },
  izbor: IZBOR,
  uredjaji: SVI,
  nacin: 'ladice',
  polazna: null,
  ...x,
})
const ok = (z: Zahtjev): Kuhinja => {
  const r = slozi(z)
  if ('razlog' in r) throw new Error(`${z.oblik}: ${JSON.stringify(r.razlog)}`)
  return r.kuhinja
}

describe('raspored', () => {
  it('100 nasumičnih kuhinja: zbir je jednak dužini, nema upozorenja i ništa ne izlazi iz zida', () => {
    let n = 0
    const odbijeno: Record<string, number> = {}
    for (let s = 1; n < 100 && s < 600; s++) {
      const z = nasumicanZahtjev(s)
      const r = slozi(z)
      if ('razlog' in r) {
        odbijeno[r.razlog.kod] = (odbijeno[r.razlog.kod] ?? 0) + 1
        continue
      }
      n++
      const k = r.kuhinja
      for (const niz of k.nizovi) {
        expect(zbir(niz.donji), `sjeme ${s}`).toBe(niz.duzina)
        if (niz.mjesto !== 'ostrvo') {
          expect(zbir(niz.gornji), `sjeme ${s}`).toBe(niz.duzina)
          expect(niz.pocetak + niz.duzina).toBeLessThanOrEqual(duzinaZida(k.prostor, niz.mjesto))
        }
      }
      expect(provjeri(k), `sjeme ${s} ${JSON.stringify(k.nizovi)}`).toEqual([])
    }
    expect(n).toBe(100)
  }, 30000)

  it('prazna prostorija dovoljnih mjera uvijek dobije kuhinju, u svakoj dužini zida', () => {
    for (const oblik of OBLICI)
      for (let sirina = 150, n = 0; sirina <= 600; sirina += 5, n++) {
        const dubina = [180, 210, 225, 262, 350, 420, 600][n % 7] as number
        const nacin = n % 4 < 2 ? 'ladice' : 'povoljno'
        const z = zahtjev({ oblik, nacin, prostor: { sirina, dubina, visina: 262 }, voda: { zid: 0, od: sirina / 2 } })
        const s = staje(z)
        const r = slozi(z)
        expect('razlog' in r, `${oblik} ${sirina}x${dubina} ${nacin} ${JSON.stringify(s)}`).toBe(s !== null)
      }
  }, 30_000)

  it('kratak zid kaže koliko nedostaje i nudi oblik koji staje', () => {
    const r = staje(zahtjev({ prostor: { sirina: 160, dubina: 500, visina: 262 } }))
    expect(r).toMatchObject({ kod: 'uzak', treba: 180, ima: 160 })
    expect(staje(zahtjev({ oblik: 'U', prostor: { sirina: 200, dubina: 400, visina: 262 } }))?.najblizi).toBeTruthy()
  })

  it('zaobilazi vrata i prozor, a visoki element ne staje ispred prozora', () => {
    const k = ok(
      zahtjev({
        prostor: { sirina: 480, dubina: 400, visina: 262 },
        otvori: [
          { vrsta: 'vrata', zid: 0, od: 0, sirina: 90, parapet: 0, visina: 205 },
          { vrsta: 'prozor', zid: 0, od: 360, sirina: 110, parapet: 100, visina: 120 },
        ],
      }),
    )
    const niz = k.nizovi[0] as Kuhinja['nizovi'][number]
    expect(niz.pocetak).toBeGreaterThanOrEqual(90)
    for (const e of polozaji(niz, niz.donji))
      if (['frizider', 'rerna'].includes(e.vrsta)) expect(preklapa(e.od, e.do, 360, 470)).toBe(false)
    for (const e of polozaji(niz, niz.gornji))
      if (e.vrsta !== 'praznina') expect(preklapa(e.od, e.do, 360, 470)).toBe(false)
  })

  it('sudopera ide prema vodi', () => {
    const gdje = (od: number) => {
      const niz = ok(zahtjev({ prostor: { sirina: 540, dubina: 400, visina: 262 }, voda: { zid: 0, od } })).nizovi[0]
      const e = polozaji(niz as { pocetak: number }, niz?.donji ?? []).find((x) => x.vrsta === 'sudopera')
      return ((e?.od ?? 0) + (e?.do ?? 0)) / 2
    }
    expect(gdje(100)).toBeLessThan(gdje(430))
  })

  it('u maloj kuhinji kaže šta nije stalo', () => {
    const r = slozi(zahtjev({ prostor: { sirina: 185, dubina: 300, visina: 262 }, voda: { zid: 0, od: 60 } }))
    if ('razlog' in r) throw new Error('mora da stane')
    expect(r.promjene.map((p) => p.kod)).toContain('izostavljeno')
  })
})
