// Od kuhinje (centimetri) do prostora za 3D (metri): soba, okviri nizova, kutije koje zaklanjaju svjetlo i pravac sunca.
import { frontoviDonjeg, frontoviGornjeg, type Uslovi } from '../kuhinja/fronte.ts'
import { DUBINA_OSTRVA, jeVisok, type Kuhinja, type Niz, polozaji, UGAO, VISECI } from '../kuhinja/model.ts'
import type { Otvor, Soba, Sunce, Vektor, Zid as ZidSobe } from './svjetlo.ts'

export const LIN = 1.45
export const PLOCA_V = 0.92
export const DUB = 0.6
export const DUB_G = 0.375
export const OSTRVO_IZA = DUBINA_OSTRVA / 100 - DUB

export const vrhKuhinje = (visina: number) => Math.min(VISECI.do / 100, visina / 100 - 0.05)
const ZIDOVI: ZidSobe[] = ['kuhinja', 'desni', 'naspram', 'lijevi']

export type Komad<E> = E & { i: number; a: number; b: number }
/** Niz viđen spreda: a i b idu slijeva nadesno za onoga ko stoji ispred njega. */
export type Okvir = {
  niz: Niz
  o: Vektor
  /** Nadesno i ka sobi. */
  x: Vektor
  n: Vektor
  duzina: number
  donji: Komad<Niz['donji'][number]>[]
  gornji: Komad<Niz['gornji'][number]>[]
  /** Gdje se niz sastaje sa uglom koji pripada glavnom zidu. */
  ugao: 'lijevo' | 'desno' | null
  ugaoGore: boolean
  ostrvo: boolean
}

export function okviri(k: Kuhinja): Okvir[] {
  const W = k.prostor.sirina / 100
  const D = k.prostor.dubina / 100
  const glavni = k.nizovi.find((n) => n.mjesto === 0)
  return k.nizovi.map((niz) => {
    const m = niz.mjesto
    const ostrvo = m === 'ostrvo'
    const krak = (m === 1 || m === 3) && niz.pocetak === UGAO
    const uglovni = krak && glavni?.donji[m === 1 ? glavni.donji.length - 1 : 0]?.vrsta === 'ugaoni'
    const gornjiUgao = krak && glavni?.gornji[m === 1 ? glavni.gornji.length - 1 : 0]?.vrsta === 'ugaoni'
    const S = uglovni ? 0 : niz.pocetak / 100
    const E = (niz.pocetak + niz.duzina) / 100
    const obrnuto = m === 2 || m === 3 || ostrvo
    const red = <T extends { sirina: number }>(e: readonly T[]): Komad<T>[] => {
      const r = polozaji(niz, e).map(({ od, do: kraj, ...ostalo }) => ({
        ...(ostalo as unknown as T),
        i: ostalo.i,
        a: obrnuto ? E - kraj / 100 : od / 100 - S,
        b: obrnuto ? E - od / 100 : kraj / 100 - S,
      }))
      return obrnuto ? r.reverse() : r
    }
    const okvir = (): Pick<Okvir, 'o' | 'x' | 'n'> => {
      if (m === 0) return { o: [S, 0, 0], x: [1, 0, 0], n: [0, 0, 1] }
      if (m === 1) return { o: [W, 0, S], x: [0, 0, 1], n: [-1, 0, 0] }
      if (m === 2) return { o: [E, 0, D], x: [-1, 0, 0], n: [0, 0, -1] }
      if (m === 3) return { o: [0, 0, E], x: [0, 0, -1], n: [1, 0, 0] }
      return { o: [E, 0, (niz.odmak ?? 0) / 100 + DUB], x: [-1, 0, 0], n: [0, 0, -1] }
    }
    return {
      niz,
      ...okvir(),
      duzina: E - S,
      donji: red(niz.donji),
      gornji: red(niz.gornji),
      ugao: uglovni ? (m === 1 ? 'lijevo' : 'desno') : null,
      ugaoGore: !!gornjiUgao,
      ostrvo,
    }
  })
}
export const uSobu = (o: Pick<Okvir, 'o' | 'x' | 'n'>, u: number, y: number, v: number): [number, number, number] => [
  o.o[0] + o.x[0] * u + o.n[0] * v,
  y,
  o.o[2] + o.x[2] * u + o.n[2] * v,
]

/** x0, x1, y0, y1, z0, z1 */
export type Kutija = [number, number, number, number, number, number]
export function kutije(k: Kuhinja, O: Okvir[]): Kutija[] {
  const r: Kutija[] = []
  const vrh = vrhKuhinje(k.prostor.visina)
  for (const o of O) {
    const dodaj = (a: number, b: number, y0: number, y1: number, v0: number, v1: number) => {
      const p = uSobu(o, a, y0, v0)
      const q = uSobu(o, b, y1, v1)
      r.push([Math.min(p[0], q[0]), Math.max(p[0], q[0]), y0, y1, Math.min(p[2], q[2]), Math.max(p[2], q[2])])
    }
    const spoji = <E extends { a: number; b: number }>(
      e: E[],
      f: (e: E) => boolean,
      g: (a: number, b: number) => void,
    ) => {
      let od: number | null = null
      for (const [i, x] of e.entries()) {
        if (f(x) && od === null) od = x.a
        if (od !== null && (!f(x) || i === e.length - 1)) {
          g(od, f(x) ? x.b : x.a)
          od = null
        }
      }
    }
    const v0 = o.ostrvo ? -OSTRVO_IZA : 0
    spoji(
      o.donji,
      (e) => e.vrsta !== 'praznina' && !jeVisok(e.vrsta),
      (a, b) => dodaj(a, b, 0, PLOCA_V, v0, DUB),
    )
    spoji(
      o.donji,
      (e) => jeVisok(e.vrsta),
      (a, b) => dodaj(a, b, 0, vrh, 0, DUB),
    )
    spoji(
      o.gornji,
      (e) => e.vrsta !== 'praznina',
      (a, b) => dodaj(a, b, LIN, vrh, 0, DUB_G),
    )
  }
  return r
}

export const otvoriSobe = (k: Kuhinja): (Otvor & { vrata: boolean })[] =>
  k.otvori.map((o) => ({
    zid: ZIDOVI[o.zid] as ZidSobe,
    od: o.od / 100,
    sirina: o.sirina / 100,
    parapet: o.parapet / 100,
    visina: o.visina / 100,
    // krilo je najviše 147 cm, kao na odobrenom prozoru
    polja: Math.ceil(o.sirina / 147),
    vrata: o.vrsta === 'vrata',
  }))
export const sobaOd = (k: Kuhinja, boje: Soba['boje']): Soba => ({
  w: k.prostor.sirina / 100,
  d: k.prostor.dubina / 100,
  h: k.prostor.visina / 100,
  // vrata su zatvorena, pa svjetlo ulazi samo kroz prozore; soba bez prozora dobija ga na zidu bez elemenata
  otvori: (() => {
    const p = otvoriSobe(k).filter((o) => !o.vrata)
    if (p.length) return p.map(({ vrata: _, ...o }) => o)
    const zid = ([2, 3, 1] as const).find((m) => !k.nizovi.some((n) => n.mjesto === m)) ?? 2
    const L = (zid === 2 ? k.prostor.sirina : k.prostor.dubina) / 100
    const s = Math.min(2.2, L - 0.4)
    return [{ zid: ZIDOVI[zid] as ZidSobe, od: (L - s) / 2, sirina: s, parapet: 0.3, visina: 1.8, polja: 2 }]
  })(),
  boje,
})

/** Sunce ulazi kroz najveći prozor, ukoso prema kuhinji, pod istim uglom kao u odobrenoj sobi. */
export function sunceZa(soba: Soba, jacina: number, boja: Vektor): Sunce & { ugao: number } {
  const p = [...soba.otvori].sort((a, b) => b.sirina * b.visina - a.sirina * a.visina)[0]
  const zid = p?.zid ?? 'lijevi'
  // pravac kojim sunce putuje, u ravni poda
  const [x, z] = { lijevi: [1, -0.52], desni: [-1, -0.52], naspram: [0.52, -1], kuhinja: [0.42, 1] }[zid] as [
    number,
    number,
  ]
  const l = Math.hypot(x, 0.46, z)
  const ka: Vektor = [-x / l, 0.46 / l, -z / l]
  return { ka, jacina: [jacina * boja[0], jacina * boja[1], jacina * boja[2]], ugao: Math.atan2(ka[2], ka[0]) }
}

type Uglovi = Pick<Okvir, 'donji' | 'gornji' | 'duzina' | 'ugao'>
/** Na kojoj su strani šarke jednih vrata: dalje od ugla i od zida uz koji element stoji. */
export function uslovi(k: Kuhinja, o: Uglovi, e: { a: number; b: number; vrsta: string }, gore: boolean): Uslovi {
  const red: { a: number; b: number }[] = gore ? o.gornji : o.donji
  const sredina = (e.a + e.b) / 2 <= o.duzina / 2
  const i = red.findIndex((x) => x.a === e.a)
  const niski = o.ugao === 'desno' ? true : o.ugao === 'lijevo' ? false : sredina
  return {
    vrh: Math.round(vrhKuhinje(k.prostor.visina) * 1000),
    sarkaLijevo: gore ? sredina : jeVisok(e.vrsta) ? (i === 0 ? true : i === red.length - 1 ? false : niski) : niski,
    keramicka: k.izbor.sudopera === 'keramicka',
    ugaoDesno: i > 0 && i === red.length - 1,
  }
}
export const frontoviNiza = (k: Kuhinja, o: Uglovi) => ({
  donji: o.donji.map((e) => frontoviDonjeg(e.vrsta, e.sirina, uslovi(k, o, e, false))),
  gornji: o.gornji.map((e) => frontoviGornjeg(e.vrsta, e.sirina, uslovi(k, o, e, true))),
})

/** Neprekidni dijelovi radne ploče, i da li im je koji kraj slobodan (tada dobija bočnu ploču). */
export type DioPloce = { a: number; b: number; lijevo: boolean; desno: boolean; od: number; do: number }
export function dijeloviPloce(k: Kuhinja, o: Okvir): DioPloce[] {
  const spojeni: [number, number][] = []
  for (const e of o.donji) {
    if (e.vrsta === 'praznina' || jeVisok(e.vrsta)) continue
    const z = spojeni[spojeni.length - 1]
    if (z && Math.abs(z[1] - e.a) < 1e-4) z[1] = e.b
    else spojeni.push([e.a, e.b])
  }
  return spojeni.map(([d0, d1]) => {
    let [a, b] = [d0, d1]
    const [lijevo, desno] = [slobodanKraj(k, o, a, true), slobodanKraj(k, o, b, false)]
    if (o.ugao === 'lijevo' && a < 0.91) a = DUB
    if (o.ugao === 'desno' && b > o.duzina - 0.91) b = o.duzina - DUB
    // glavni niz ide do zida, a bočni počinje na ivici njegove ploče
    return {
      a,
      b,
      lijevo,
      desno,
      od: o.ugao === 'lijevo' && a === DUB ? PLOCA_D : a - (lijevo ? PREKO : 0),
      do: o.ugao === 'desno' && b === o.duzina - DUB ? o.duzina - PLOCA_D : b + (desno ? PREKO : 0),
    }
  })
}
/** Dubina ploče i koliko prelazi preko slobodnog kraja. */
export const PLOCA_D = 0.622
const PREKO = 0.021
export const naZiduKraj = (o: Okvir, x: number) =>
  Math.abs(x - (o.ugao === 'lijevo' ? 0.9 : 0)) < 1e-3 ||
  Math.abs(x - (o.ugao === 'desno' ? o.duzina - 0.9 : o.duzina)) < 1e-3
export function slobodanKraj(k: Kuhinja, o: Okvir, x: number, lijevo: boolean) {
  if (o.ostrvo) return true
  if (o.donji.some((e) => jeVisok(e.vrsta) && (Math.abs(e.a - x) < 1e-3 || Math.abs(e.b - x) < 1e-3))) return false
  if (o.ugao && naZiduKraj(o, x) && lijevo === (o.ugao === 'lijevo')) return false
  const kraj = lijevo ? x < 1e-3 : x > o.duzina - 1e-3
  if (!kraj) return true
  // kraj niza je slobodan samo kad nije uz bočni zid
  const s = o.o[0] + o.x[0] * x
  const z = o.o[2] + o.x[2] * x
  const [W, D] = [k.prostor.sirina / 100, k.prostor.dubina / 100]
  return Math.abs(o.x[0]) > 0.5 ? s > 0.01 && s < W - 0.01 : z > 0.01 && z < D - 0.01
}
