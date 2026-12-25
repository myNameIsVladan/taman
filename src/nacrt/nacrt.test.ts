import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { ispravi } from '../kuhinja/ispravke.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { provjeri } from '../kuhinja/pravila.ts'
import { premjesti } from '../kuhinja/uredi.ts'
import { brojevi, uzBroj } from '../tekst/brojevi.ts'
import { recenice, slijeva } from '../tekst/recenice.ts'
import { crtajTlocrt } from './tlocrt.ts'
import { crtajZid } from './zid.ts'

describe('nacrt', () => {
  it('svaki niz ima sve elemente, istim redom kao da stojite ispred njega', () => {
    for (const { kuhinja: k } of kuhinje)
      for (const n of k.nizovi) {
        const c = crtajZid(k, n.mjesto, { w: 340, h: 170, bira: (i) => `e${i}` })
        expect(c.svg.match(/data-el=/g)).toHaveLength(n.donji.length)
        expect(c.redom.map((e) => e.i)).toEqual(slijeva(k, n.mjesto).map((e) => e.i))
        expect(c.redom.at(-1)?.b).toBeCloseTo(n.duzina / 100, 5)
        expect(c.svg).not.toMatch(/NaN|undefined|Infinity/)
      }
  })
  it('tlocrt i kote nemaju neispravnih brojeva', () => {
    for (const { kuhinja: k } of kuhinje) {
      const s = crtajTlocrt(k.prostor, k.otvori, k, {
        w: 190,
        h: 190,
        metar: brojevi('me').metar,
        voda: k.voda,
        struja: k.struja,
        oko: { x: 2, z: 9, cx: 2, cz: 0 },
      })
      expect(s.svg).not.toMatch(/NaN|undefined|Infinity/)
      expect(s.svg).toContain(' m</text>')
    }
  })
})

describe('rečenice', () => {
  it('nijedna ne ostavlja prazan umetak, na oba jezika', () => {
    for (const j of ['me', 'en'] as const) {
      const r = recenice(j)
      let n = 0
      for (const { kuhinja: k } of kuhinje)
        for (const z of k.nizovi)
          for (let i = 0; i < z.donji.length; i++)
            for (let na = 0; na < z.donji.length; na++) {
              const p = premjesti(k, { mjesto: z.mjesto, i }, na)
              for (const u of p ? provjeri(p.kuhinja) : []) {
                n++
                const s = [r.upozorenje((p as { kuhinja: Kuhinja }).kuhinja, u), r.uputstvo(u)]
                if (n % 25 === 0)
                  s.push(...(ispravi((p as { kuhinja: Kuhinja }).kuhinja, u)?.promjene ?? []).map(r.izmjena))
                for (const x of s) expect(x).toMatch(/^[^{}]{8,}$/)
              }
            }
      expect(n).toBeGreaterThan(50)
    }
  }, 30_000)
  it('brojevi i oblici riječi', () => {
    expect(brojevi('me').raspon({ od: 9000, do: 11000 })).toBe('9.000–11.000 €')
    expect(brojevi('en').raspon({ od: 9000, do: 11000 })).toBe('€9,000–11,000')
    expect(brojevi('me').metar(335)).toBe('3,35 m')
    expect([1, 3, 12, 21, 24].map((n) => uzBroj('me', n, 'šerpa|šerpe|šerpi'))).toEqual([
      'šerpa',
      'šerpe',
      'šerpi',
      'šerpa',
      'šerpe',
    ])
    expect(recenice('me').staje({ tanjiri: 12, cinije: 6, serpe: 3 })).toBe('Staje 12 tanjira, 6 činija i 3 šerpe.')
    expect(recenice('en').staje({ serpe: 1 })).toBe('Holds 1 pan.')
  })
})
