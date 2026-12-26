import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { procitaj, zapisi } from './link.ts'
import type { Kuhinja } from './model.ts'
import { nasumicanZahtjev } from './proba.ts'
import { slozi } from './raspored/oblici.ts'

const glavna = kuhinje[0]?.kuhinja as Kuhinja

describe('link', () => {
  it('šest kuhinja: isto poslije zapisa i čitanja, do 300 znakova', () => {
    for (const { id, kuhinja } of kuhinje) {
      const z = zapisi(kuhinja)
      expect(z.length, id).toBeLessThanOrEqual(300)
      expect(z).toMatch(/^[A-Za-z0-9_-]+$/)
      expect(procitaj(z)).toEqual({ kuhinja, zamjene: [] })
    }
  })
  it('nasumične kuhinje se vraćaju iste', () => {
    let n = 0
    for (let s = 1; s < 200; s++) {
      const r = slozi(nasumicanZahtjev(s))
      if ('razlog' in r) continue
      n++
      const z = zapisi(r.kuhinja)
      expect(z.length).toBeLessThanOrEqual(300)
      expect(procitaj(z), `sjeme ${s}`).toEqual({ kuhinja: r.kuhinja, zamjene: [] })
    }
    expect(n).toBeGreaterThan(50)
  })
  it('oštećen, prekratak, prazan i nepoznat zapis se ne otvara', () => {
    const z = zapisi(glavna)
    expect(procitaj(z.slice(0, -4))).toEqual({ greska: 'ostecen' })
    expect(procitaj('')).toEqual({ greska: 'ostecen' })
    expect(procitaj('1!!')).toEqual({ greska: 'ostecen' })
    expect(procitaj(`z${z.slice(1)}`)).toEqual({ greska: 'nepoznata-verzija' })
    let uhvaceno = 0
    for (let i = 1; i < z.length; i++) {
      const x = z.slice(0, i) + (z[i] === 'A' ? 'B' : 'A') + z.slice(i + 1)
      const r = procitaj(x)
      if ('greska' in r) uhvaceno++
    }
    expect(uhvaceno / (z.length - 1)).toBeGreaterThan(0.97)
  })
  it('materijal van ponude se zamijeni iz iste grupe, uz poruku', () => {
    const z = zapisi({ ...glavna, izbor: { ...glavna.izbor, ploca: 'ukinuti-kamen' } })
    const r = procitaj(z)
    if ('greska' in r) throw new Error('mora da se otvori')
    expect(r.zamjene).toEqual(['ploca'])
    expect(r.kuhinja.izbor.ploca).not.toBe('ukinuti-kamen')
  })
  it('nove vrste i slobodne širine prolaze kroz link, a stari link sa istim sadržajem se čita isto', () => {
    const n = glavna.nizovi[0] as Kuhinja['nizovi'][number]
    const donji = n.donji.map((e) => ({ ...e }))
    donji.splice(1, 1, { vrsta: 'metle', sirina: 43 }, { vrsta: 'flase', sirina: 15 })
    const duzina = donji.reduce((s, e) => s + e.sirina, 0)
    const k: Kuhinja = {
      ...glavna,
      prostor: { ...glavna.prostor, sirina: 600 },
      nizovi: [
        {
          ...n,
          duzina,
          donji,
          gornji: [
            { vrsta: 'police-gore', sirina: 37 },
            { vrsta: 'praznina', sirina: duzina - 37 },
          ],
        },
      ],
    }
    expect(procitaj(zapisi(k))).toEqual({ kuhinja: k, zamjene: [] })
  })
  it('sačuvani primjer verzije 1 se i dalje čita', () => {
    const r = procitaj(PRIMJER_1)
    expect('kuhinja' in r && r.kuhinja.oblik).toBe('ostrvo')
  })
})
// zapis glavne kuhinje iz prve objavljene verzije; ne mijenjati
const PRIMJER_1 = '1kTWhBhYbtwAHwIwMggQTSGB4bwrQWneM8KDwHgWgtIPENc-ivGFBLQUAHbe3-3yt423Ey5XWPaxNxfNxGg'
