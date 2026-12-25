import { describe, expect, it } from 'vitest'
import { KUHINJE, kuhinje, NIVO_OD } from '../firma/kuhinje/index.ts'
import { cijena } from './cijena.ts'
import { provjeri } from './pravila.ts'
import { prijedlozi } from './prijedlozi.ts'
import { nasumicanZahtjev } from './proba.ts'

describe('šest kuhinja', () => {
  it('nijedna ne daje upozorenje, a cijena je u svom nivou', () => {
    expect(kuhinje.map((k) => k.id)).toEqual([...KUHINJE])
    const iznad = { osnovna: NIVO_OD.srednja, srednja: NIVO_OD.premium, premium: Number.POSITIVE_INFINITY }
    for (const { id, nivo, kuhinja } of kuhinje) {
      expect(provjeri(kuhinja), id).toEqual([])
      expect(cijena(kuhinja).od, id).toBeGreaterThanOrEqual(NIVO_OD[nivo])
      expect(cijena(kuhinja).od, id).toBeLessThan(iznad[nivo])
    }
  })
  it('zajedno pokazuju svih pet oblika', () => {
    expect(new Set(kuhinje.map((k) => k.kuhinja.oblik)).size).toBe(5)
  })
})

describe('dva prijedloga', () => {
  it('oba prolaze provjeru, prvi je povoljniji, drugi nema manje ladica', () => {
    let n = 0
    for (let s = 1000; n < 60; s++) {
      const { nacin: _, ...z } = nasumicanZahtjev(s)
      const r = prijedlozi(z)
      if ('razlog' in r) continue
      n++
      const [a, b] = r
      if (!a || !b) throw new Error('trebaju dva')
      expect([...provjeri(a.kuhinja), ...provjeri(b.kuhinja)], `sjeme ${s}`).toEqual([])
      expect(a.cijena.ukupno, `sjeme ${s}`).toBeLessThan(b.cijena.ukupno)
      const ladica = (p: typeof a) =>
        p.kuhinja.nizovi.flatMap((x) => x.donji).filter((e) => e.vrsta === 'ladice').length
      expect(ladica(b), `sjeme ${s}`).toBeGreaterThanOrEqual(ladica(a))
    }
  })
  it('sve što nije stalo ili je pomjereno je u spisku promjena', () => {
    for (let s = 2000; s < 2060; s++) {
      const { nacin: _, ...z } = nasumicanZahtjev(s)
      const r = prijedlozi(z)
      if ('razlog' in r) continue
      for (const p of r) {
        const ima = p.kuhinja.nizovi.flatMap((x) => x.donji.map((e) => e.vrsta))
        const rekao = p.promjene.map((x) => ('uredjaj' in x ? x.uredjaj : x.kod))
        if (z.uredjaji.vrste.includes('frizider') && !ima.includes('frizider')) expect(rekao).toContain('frizider')
        if (z.uredjaji.vrste.includes('masina') && !ima.includes('masina')) expect(rekao).toContain('masina')
      }
    }
  })
})
