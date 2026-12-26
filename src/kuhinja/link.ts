// Zapis kuhinje u link: znak verzije, pa bitovi u base64url sa kontrolnim zbirom na kraju (ugovori/link.md).
// Izbor se piše kao kratak otisak oznake, pa nov materijal ne mijenja stare linkove.
import { KUHINJE, type OznakaKuhinje } from '../firma/kuhinje/oznake.ts'
import { POLJA, type Polje, ponuda } from './cijena.ts'
import {
  AMBIJENTI,
  DONJI,
  DOZVOLJENE,
  DOZVOLJENE_GORE,
  duzinaZida,
  GORNJI,
  GRANICE,
  KLASE,
  type Kuhinja,
  type Mjesto,
  type Niz,
  OBLICI,
  type Otvor,
  POPUNA_DO,
  preklapa,
  type Tacka,
  UREDJAJI,
  type Zid,
  zbir,
} from './model.ts'

export type Procitano = { kuhinja: Kuhinja; zamjene: Polje[] } | { greska: 'ostecen' | 'nepoznata-verzija' }
/** Bita za vrstu donjeg elementa, po verziji zapisa. */
const VERZIJE: Record<string, number> = { 1: 4, 2: 5 }
const VERZIJA = '2'
const BITA_GORE = 4
const MJESTA: Mjesto[] = [0, 1, 2, 3, 'ostrvo']
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

export const otisak = (s: string) => {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0
  return (h ^ (h >>> 12) ^ (h >>> 24)) & 0xfff
}
const zbirBitova = (b: number[]) => {
  let c = 0xffff
  for (const bit of b) {
    const x = ((c >> 15) & 1) ^ bit
    c = (c << 1) & 0xffff
    if (x) c ^= 0x1021
  }
  return c
}

class Pisac {
  b: number[] = []
  pisi(v: number, n: number) {
    if (!Number.isInteger(v) || v < 0 || v >= 2 ** n) throw new RangeError(`vrijednost ${v} ne staje u ${n} bita`)
    for (let i = n - 1; i >= 0; i--) this.b.push((v >> i) & 1)
  }
  kraj() {
    this.pisi(zbirBitova(this.b), 16)
    let s = ''
    for (let i = 0; i < this.b.length; i += 6) {
      let v = 0
      for (let j = 0; j < 6; j++) v = v * 2 + (this.b[i + j] ?? 0)
      s += ABC[v]
    }
    return s
  }
}
class Lose extends Error {}
class Citac {
  b: number[] = []
  i = 0
  constructor(s: string) {
    for (const z of s) {
      const v = ABC.indexOf(z)
      if (v < 0) throw new Lose()
      for (let j = 5; j >= 0; j--) this.b.push((v >> j) & 1)
    }
  }
  citaj(n: number) {
    if (this.i + n > this.b.length) throw new Lose()
    let v = 0
    for (let j = 0; j < n; j++) v = v * 2 + (this.b[this.i++] as number)
    return v
  }
  iz<T>(spisak: readonly T[], n: number): T {
    const v = spisak[this.citaj(n)]
    if (v === undefined) throw new Lose()
    return v
  }
  kraj() {
    const zbir = zbirBitova(this.b.slice(0, this.i))
    if (this.citaj(16) !== zbir) throw new Lose()
    const ostatak = this.b.slice(this.i)
    if (ostatak.length >= 6 || ostatak.some(Boolean)) throw new Lose()
  }
}

export function zapisi(k: Kuhinja): string {
  const p = new Pisac()
  const red = <T>(spisak: readonly T[], v: T, n: number) => p.pisi(spisak.indexOf(v), n)
  const tacka = (t: Tacka) => {
    p.pisi(t.zid, 2)
    p.pisi(t.od, 10)
  }
  red(OBLICI, k.oblik, 3)
  p.pisi(k.prostor.sirina, 10)
  p.pisi(k.prostor.dubina, 10)
  p.pisi(k.prostor.visina, 9)
  p.pisi(k.otvori.length, 4)
  for (const o of k.otvori) {
    p.pisi(o.vrsta === 'vrata' ? 1 : 0, 1)
    tacka(o)
    p.pisi(o.sirina, 10)
    p.pisi(o.parapet, 9)
    p.pisi(o.visina, 9)
  }
  tacka(k.voda)
  tacka(k.struja)
  p.pisi(k.nizovi.length, 3)
  for (const n of k.nizovi) {
    red(MJESTA, n.mjesto, 3)
    p.pisi(n.pocetak, 10)
    p.pisi(n.duzina, 10)
    if (n.mjesto === 'ostrvo') p.pisi(n.odmak ?? 0, 10)
    for (const [spisak, elementi, bita] of [
      [DONJI, n.donji, VERZIJE[VERZIJA] as number],
      [GORNJI, n.gornji, BITA_GORE],
    ] as const) {
      p.pisi(elementi.length, 5)
      for (const e of elementi) {
        red(spisak as readonly string[], e.vrsta, bita)
        p.pisi(e.sirina, e.vrsta === 'praznina' ? 10 : 7)
      }
    }
  }
  for (const f of POLJA) p.pisi(otisak(k.izbor[f]), 12)
  p.pisi(k.izbor.led ? 1 : 0, 1)
  red(AMBIJENTI, k.izbor.ambijent, 3)
  red(KLASE, k.uredjaji.klasa, 2)
  for (const u of UREDJAJI) p.pisi(k.uredjaji.vrste.includes(u) ? 1 : 0, 1)
  p.pisi(k.uredjaji.uCijeni ? 1 : 0, 1)
  p.pisi(k.polazna ? KUHINJE.indexOf(k.polazna as OznakaKuhinje) + 1 : 0, 4)
  return VERZIJA + p.kraj()
}

function razlozi(s: string, bitaDolje: number): { kuhinja: Kuhinja; zamjene: Polje[] } {
  const c = new Citac(s)
  const tacka = (): Tacka => ({ zid: c.citaj(2) as Zid, od: c.citaj(10) })
  const oblik = c.iz(OBLICI, 3)
  const prostor = { sirina: c.citaj(10), dubina: c.citaj(10), visina: c.citaj(9) }
  const otvori = Array.from({ length: c.citaj(4) }, (): Otvor => {
    const vrsta = c.citaj(1) ? 'vrata' : 'prozor'
    return { vrsta, ...tacka(), sirina: c.citaj(10), parapet: c.citaj(9), visina: c.citaj(9) }
  })
  const voda = tacka()
  const struja = tacka()
  const nizovi = Array.from({ length: c.citaj(3) }, (): Niz => {
    const mjesto = c.iz(MJESTA, 3)
    const pocetak = c.citaj(10)
    const duzina = c.citaj(10)
    const odmak = mjesto === 'ostrvo' ? { odmak: c.citaj(10) } : {}
    const elementi = <V extends string>(spisak: readonly V[], bita: number) =>
      Array.from({ length: c.citaj(5) }, () => {
        const vrsta = c.iz(spisak, bita)
        return { vrsta, sirina: c.citaj(vrsta === 'praznina' ? 10 : 7) }
      })
    const donji = elementi(DONJI, bitaDolje)
    return { mjesto, pocetak, duzina, ...odmak, donji, gornji: elementi(GORNJI, BITA_GORE) }
  })
  const zamjene: Polje[] = []
  const izbor = Object.fromEntries(
    POLJA.map((f) => {
      const o = c.citaj(12)
      const spisak = ponuda(f)
      const id = spisak.find((x) => otisak(x) === o)
      if (!id) zamjene.push(f)
      return [f, id ?? spisak[0]]
    }),
  ) as Record<Polje, string>
  const led = c.citaj(1) === 1
  const ambijent = c.iz(AMBIJENTI, 3)
  const klasa = c.iz(KLASE, 2)
  const vrste = UREDJAJI.filter(() => c.citaj(1) === 1)
  const uCijeni = c.citaj(1) === 1
  const pol = c.citaj(4)
  c.kraj()
  const kuhinja: Kuhinja = {
    oblik,
    prostor,
    otvori,
    voda,
    struja,
    nizovi,
    izbor: { ...izbor, led, ambijent },
    uredjaji: { klasa, vrste, uCijeni },
    polazna: pol ? (KUHINJE[pol - 1] ?? null) : null,
  }
  if (!uGranicama(kuhinja)) throw new Lose()
  return { kuhinja, zamjene }
}

/** Mjere iz tuđeg linka moraju biti moguće; upozorenja su dozvoljena, nemoguće mjere nisu. */
export function uGranicama(k: Kuhinja): boolean {
  const u = (v: number, [a, b]: readonly [number, number]) => v >= a && v <= b
  if (
    !u(k.prostor.sirina, GRANICE.sirina) ||
    !u(k.prostor.dubina, GRANICE.dubina) ||
    !u(k.prostor.visina, GRANICE.visina)
  )
    return false
  const naZidu = (t: Tacka, sirina = 0) => t.od + sirina <= duzinaZida(k.prostor, t.zid)
  if (!naZidu(k.voda) || !naZidu(k.struja)) return false
  for (const [i, o] of k.otvori.entries()) {
    if (o.sirina < 1 || o.visina < 1 || !naZidu(o, o.sirina) || o.parapet + o.visina > k.prostor.visina) return false
    if (k.otvori.some((x, j) => j > i && x.zid === o.zid && preklapa(o.od, o.od + o.sirina, x.od, x.od + x.sirina)))
      return false
  }
  if (!k.nizovi.length || new Set(k.nizovi.map((n) => n.mjesto)).size !== k.nizovi.length) return false
  return k.nizovi.every((n) => {
    const granica = n.mjesto === 'ostrvo' ? k.prostor.sirina : duzinaZida(k.prostor, n.mjesto)
    if (n.pocetak + n.duzina > granica || zbir(n.donji) !== n.duzina) return false
    if (n.mjesto === 'ostrvo' ? n.gornji.length > 0 || (n.odmak ?? 0) > k.prostor.dubina : zbir(n.gornji) !== n.duzina)
      return false
    const popuna = (e: { vrsta: string; sirina: number }) =>
      e.vrsta === 'praznina' || (e.sirina >= 1 && e.sirina <= POPUNA_DO)
    return (
      n.donji.every((e) => DOZVOLJENE[e.vrsta]?.includes(e.sirina) ?? popuna(e)) &&
      n.gornji.every((e) => DOZVOLJENE_GORE[e.vrsta]?.includes(e.sirina) ?? popuna(e))
    )
  })
}

export function procitaj(zapis: string): Procitano {
  if (zapis.length < 2) return { greska: 'ostecen' }
  const bitaDolje = VERZIJE[zapis[0] as string]
  if (!bitaDolje) return { greska: 'nepoznata-verzija' }
  try {
    return razlozi(zapis.slice(1), bitaDolje)
  } catch (e) {
    if (e instanceof Lose) return { greska: 'ostecen' }
    throw e
  }
}
