// Okvir lista A4 i tabele, zajednički za nacrt za kupca i za majstora.
import { firma } from '../firma/firma.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni } from '../tekst/recenice.ts'
import { linija, natpis, oznaka } from './svg.ts'

/** A4 položeno; četiri jedinice su jedan milimetar. */
export const LIST_W = 1188
export const LIST_H = 840
export const RUB = 48
export const SIRINA = LIST_W - 2 * RUB
export const VRH = 106
export const DNO = 792
export const lijevo = { 'text-anchor': 'start' }
export const desno = { 'text-anchor': 'end' }
export const u = (x: number, y: number, s: string) => oznaka('g', { transform: `translate(${x} ${y})` }, s)

export type List = { opis: string; svg: string }
export type Sadrzina = { naslov: string; svg: string }

/** Zaglavlje sa firmom, naslovom i brojem strane. */
export const saZaglavljem = (r: Sadrzina[], j: Jezik): List[] =>
  r.map((l, i) => ({
    opis: popuni(tekst(j).nac.strana, { i: i + 1, n: r.length, naslov: l.naslov }),
    svg:
      natpis(RUB, 76, firma.ime, 'znak', lijevo) +
      natpis(LIST_W / 2, 76, l.naslov, 'obicno') +
      natpis(LIST_W - RUB, 76, `${i + 1} / ${r.length}`, 'tiho', desno) +
      linija(RUB, 88, LIST_W - RUB, 88, 'glavna') +
      l.svg,
  }))

/** Približno prelamanje: slova ovog pisma su u prosjeku široka 0,42 visine. */
export function prelomi(s: string, sirina: number, visina = 17): string[] {
  const naj = Math.floor(sirina / (visina * 0.42))
  const r: string[] = ['']
  for (const rijec of s.split(' ')) {
    const red = r.at(-1) as string
    if (red && red.length + 1 + rijec.length > naj) r.push(rijec)
    else r[r.length - 1] = red ? `${red} ${rijec}` : rijec
  }
  return r
}

export type Kolona = { ime: string; w: number; desno?: boolean; jako?: boolean }
export type Blok = { naslov: string; kolone: Kolona[]; redovi: string[][] }
const RED = 24
/** Tabele jedna ispod druge; kad stupac stane, ide sljedeći, pa novi list. Zaglavlje se ponavlja. */
export function tabele(blokovi: Blok[], naslov: string, stupaca = 1, dno = DNO - 30): Sadrzina[] {
  const razmak = 56
  const SW = (SIRINA - razmak * (stupaca - 1)) / stupaca
  const stupci: string[] = ['']
  let y = VRH + 18
  const stavi = (s: string, visina: number) => {
    stupci[stupci.length - 1] += s
    y += visina
  }
  const novi = () => {
    stupci.push('')
    y = VRH + 18
  }
  for (const b of blokovi) {
    if (!b.redovi.length) continue
    const mjesta = b.kolone.map((k, i) => {
      const x = b.kolone.slice(0, i).reduce((s, q) => s + q.w, 0)
      return k.desno ? x + k.w - 16 : x
    })
    const red = (celije: string[], klasa: (i: number) => string) => {
      // posljednja kolona se prelama, ostale su kratke
      const zadnja = b.kolone.length - 1
      const redovi = prelomi(celije[zadnja] ?? '', b.kolone[zadnja]?.w ?? SW)
      let s = ''
      for (const [i, k] of b.kolone.entries())
        if (i < zadnja) s += natpis(mjesta[i] as number, y, celije[i] ?? '', klasa(i), k.desno ? desno : lijevo)
      for (const [q, t] of redovi.entries())
        s += natpis(mjesta[zadnja] as number, y + q * 20, t, klasa(zadnja), b.kolone[zadnja]?.desno ? desno : lijevo)
      return { s, h: RED + (redovi.length - 1) * 20 }
    }
    const glava = () => {
      stavi(natpis(0, y, b.naslov, 'naslov', lijevo), 28)
      const g = red(
        b.kolone.map((k) => k.ime),
        () => 'tiho',
      )
      stavi(g.s, g.h)
    }
    if (y + 28 + 4 * RED > dno) novi()
    glava()
    for (const r of b.redovi) {
      if (y + red(r, () => '').h > dno + RED) {
        novi()
        glava()
      }
      const x = red(r, (i) => (b.kolone[i]?.jako ? 'jako' : 'obicno'))
      stavi(linija(0, y - 17, SW, y - 17, 'crta') + x.s, x.h)
    }
    y += 22
  }
  const r: Sadrzina[] = []
  for (let i = 0; i < stupci.length; i += stupaca)
    r.push({
      naslov,
      svg: stupci
        .slice(i, i + stupaca)
        .map((s, q) => u(RUB + q * (SW + razmak), 0, s))
        .join(''),
    })
  return r
}
