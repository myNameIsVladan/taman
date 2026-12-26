import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { cijena } from '../kuhinja/cijena.ts'
import { procitaj, zapisi } from '../kuhinja/link.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { nasumicanZahtjev } from '../kuhinja/proba.ts'
import { slozi } from '../kuhinja/raspored/oblici.ts'
import { spisak } from '../kuhinja/spisak.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { recenice } from '../tekst/recenice.ts'
import { LIST_H, LIST_W, listovi } from './listovi.ts'
import { razlikeDvije } from './sadrzaj.ts'

const natpisi = (svg: string) =>
  [...svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)].map((m) => ({ o: m[1] ?? '', s: m[2] ?? '' }))
const sto = () => {
  const r: Kuhinja[] = []
  for (let s = 1; r.length < 100; s++) {
    const x = slozi(nasumicanZahtjev(s))
    if ('kuhinja' in x) r.push({ ...x.kuhinja, uredjaji: { ...x.kuhinja.uredjaji, uCijeni: s % 2 === 0 } })
  }
  return r
}

describe('listovi nacrta', () => {
  it('na 100 kuhinja mjere, spisak i cijena su isti kao u kuhinji (SC-004)', () => {
    for (const [n, k] of sto().entries()) {
      const j = n % 2 ? 'en' : 'me'
      const b = brojevi(j)
      const r = recenice(j)
      const L = listovi(k, { j, datum: '1. 1. 2027.', slika: 'data:image/jpeg;base64,' })
      const s = L.map((l) => natpisi(l.svg).map((x) => x.s))
      // cijena na prvom i na posljednjem listu
      const c = b.raspon(cijena(k))
      expect(s[0], c).toContain(c)
      expect(s.at(-1), c).toContain(c)
      // svaki zid na svom listu: dužina, i širine čiji je zbir ta dužina
      for (const [i, z] of k.nizovi.entries()) {
        const list = L[2 + i]?.svg ?? ''
        expect(s[2 + i]).toContain(b.metar(z.duzina))
        const sirine = natpisi(list).filter((x) => /class="sir"/.test(x.o))
        const uske = z.donji.filter((e) => !sirine.some((x) => x.s === String(e.sirina)))
        // bez broja ostaju samo popune preuske da se broj pročita
        expect(uske.every((e) => e.sirina < 15)).toBe(true)
        expect(sirine.reduce((a, x) => a + Number(x.s), 0)).toBe(
          z.donji.filter((e) => !uske.includes(e)).reduce((a, e) => a + e.sirina, 0),
        )
      }
      // spisak: isti redovi, istim redom, i kad pređe na novi stupac ili list
      const redovi = spisak(k).map((x) => [
        r.element(x.vrsta),
        x.dubina ? `${x.sirina} × ${x.dubina} cm` : `${x.sirina} cm`,
        String(x.komada),
      ])
      const kraj = s.slice(2 + k.nizovi.length).flat()
      let od = 0
      for (const [ime, sirina, komada] of redovi) {
        const i = kraj.findIndex((x, q) => q >= od && (x === ime || x.startsWith(`${ime}, `)) && kraj[q + 1] === sirina)
        expect(i, `${ime} ${sirina}`).toBeGreaterThanOrEqual(0)
        expect(kraj[i + 2]).toBe(komada)
        od = i + 3
      }
    }
  }, 30_000)

  it('broj listova raste sa brojem zidova, a tekst ostaje na listu', () => {
    for (const { kuhinja: k } of kuhinje)
      for (const slika of [null, 'data:image/jpeg;base64,']) {
        const L = listovi(k, { j: 'me', datum: '1. 1. 2027.', slika })
        expect(L.length).toBeGreaterThanOrEqual(3 + k.nizovi.length)
        for (const l of L) {
          expect(l.svg).not.toMatch(/NaN|undefined|Infinity/)
          for (const x of natpisi(l.svg)) {
            const y = Number(/ y="([\d.-]+)"/.exec(x.o)?.[1])
            expect(y).toBeLessThanOrEqual(LIST_H - 40)
            expect(Number(/ x="([\d.-]+)"/.exec(x.o)?.[1])).toBeLessThanOrEqual(LIST_W)
          }
        }
        expect(L.map((l) => l.svg).join()).toContain('Nacrt nije za izradu bez mjerenja na licu mjesta.')
      }
  })
})

describe('poređenje', () => {
  const orah = kuhinje.find((k) => k.id === 'orah')?.kuhinja as Kuhinja
  it('ista kuhinja iz linka nema razlika', () => {
    const p = procitaj(zapisi(orah))
    expect('kuhinja' in p && razlikeDvije(orah, p.kuhinja, 'me')).toEqual([])
  })
  it('vidi se samo ono što je promijenjeno', () => {
    const druga = { ...orah, izbor: { ...orah.izbor, rucka: 'crna', led: !orah.izbor.led } }
    expect(razlikeDvije(orah, druga, 'me').map((x) => x[0])).toEqual(['Otvaranje', 'Svjetlo ispod visećih'])
  })
  it('kuhinje različitog oblika imaju i red koji druga nema', () => {
    const bez = { ...orah, oblik: 'zid' as const, nizovi: orah.nizovi.filter((n) => n.mjesto !== 'ostrvo') }
    const r = razlikeDvije(orah, bez, 'en')
    expect(r.some(([ime, a, b]) => ime.startsWith('Island') && a !== b)).toBe(true)
    for (const x of r) for (const y of x) expect(y).toMatch(/^[^{}]+$/)
  })
})
