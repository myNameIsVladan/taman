// Mjere kuhinje na slikama uvoda. Izmjerene su iz istog modela iz kog su slike, pa crtež leži tačno na njima.
import siroko from './siroko.json'
import telefon from './telefon.json'

/** Tačka na slici, od 0 do 1. */
export type Tacka = readonly [number, number]
export type Cetvorka = readonly [Tacka, Tacka, Tacka, Tacka]
/** Ploha na pravoj dubini (t) i ista ploha nacrtana ravno na zidu (n). */
type Ploha = { t: Cetvorka; n: Cetvorka }

type Mjere = {
  omjer: number
  linija: number[][]
  frontovi: { id: string; t: number[][]; naZidu: number[][] }[]
  rerna: { t: number[][]; naZidu: number[][] }
  ploca: { prednja: number[][]; naZidu: number[][] }
  sirine: { cm: number; t: number[][] }[]
}

export const st = (a: number, b: number, x: number) => Math.min(1, Math.max(0, (x - a) / (b - a)))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const izmedju = (a: Tacka, b: Tacka, t: number): Tacka => [mix(a[0], b[0], t), mix(a[1], b[1], t)]

const sredinaX = (e: Ploha) => (e.t[0][0] + e.t[1][0]) / 2
/** Viseći elementi imaju oznake malim slovom. */
const jeVisi = (id: string) => /^[a-d]\d?$/.test(id)

function sredi(m: Mjere) {
  const c = (x: number[][]) => x as unknown as Cetvorka
  const svi = [
    ...m.frontovi.map((f) => ({ id: f.id, t: c(f.t), n: c(f.naZidu) })),
    { id: 'rerna', t: c(m.rerna.t), n: c(m.rerna.naZidu) },
  ]
  const lijevo = Math.min(...svi.map((e) => e.t[0][0]))
  const desno = Math.max(...svi.map((e) => e.t[1][0]))
  const dno = Math.max(...svi.map((e) => e.t[0][1]))
  const vrh = Math.min(...svi.map((e) => e.t[3][1]))
  const visi = svi.filter((e) => jeVisi(e.id))
  const donja = Math.max(...visi.map((e) => e.t[0][1]))
  const iznad = Math.min(...svi.map((e) => e.n[3][1])) - 0.03
  return {
    omjer: m.omjer,
    linija: m.linija as unknown as readonly [Tacka, Tacka],
    /** Mjera cijelog zida, iznad crteža. */
    kota: [
      [Math.min(...svi.map((e) => e.n[0][0])), iznad],
      [Math.max(...svi.map((e) => e.n[1][0])), iznad],
    ] as readonly [Tacka, Tacka],
    /** Donja ivica visećih, gdje se pali svjetlo. */
    led: [
      [Math.min(...visi.map((e) => e.t[0][0])), donja],
      [Math.max(...visi.map((e) => e.t[1][0])), donja],
    ] as readonly [Tacka, Tacka],
    ploca: [m.ploca.prednja[0], m.ploca.prednja[1], m.ploca.naZidu[2], m.ploca.naZidu[3]] as unknown as Cetvorka,
    sirine: m.sirine.map((s) => ({
      cm: s.cm,
      x: ((s.t[0]?.[0] ?? 0) + (s.t[1]?.[0] ?? 0)) / 2,
      y: s.t[0]?.[1] ?? 0,
    })),
    /** Kojim redom se crtaju i kojim se pune: odozdo naviše, slijeva nadesno. */
    plohe: svi.map((e) => {
      const x = st(lijevo, desno, sredinaX(e))
      const y = st(dno, vrh, e.t[0][1])
      return { t: e.t, n: e.n, crta: x * 0.7 + y * 0.3, puni: y * 0.42 + x * 0.16 }
    }),
  }
}
export type Crtez = ReturnType<typeof sredi>
export const crtezi = { siroko: sredi(siroko), telefon: sredi(telefon) }
export type Format = keyof typeof crtezi

/** Uspravan okvir slike, na telefonu. Isto pravilo bira prvu sliku u HTML-u. */
export const USPRAVNO = '(max-width: 860px) and (max-aspect-ratio: 62/100)'
/** Koji dio slike ostaje u okviru kad se ivice sijeku. */
export const POLOZAJ: Record<Format, number> = { siroko: 0.53, telefon: 0.5 }
