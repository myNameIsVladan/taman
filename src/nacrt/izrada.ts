// Od kuhinje do radionice: korpusi, krojna lista, frontovi, okov, radna ploča i priključci. Sve je u milimetrima.
import {
  DUB,
  DUB_G,
  dijeloviPloce,
  type Komad,
  type Okvir,
  OSTRVO_IZA,
  okviri,
  PLOCA_V,
  uslovi,
  vrhKuhinje,
} from '../3d/prostor.ts'
import { izrada as I } from '../firma/izrada.ts'
import {
  DNO_VISECIH,
  type Front,
  frontoviDonjeg,
  frontoviGornjeg,
  policeDonjeg,
  policeGornjeg,
  RERNA_VISOKA,
  ZAZOR,
} from '../kuhinja/fronte.ts'
import { type Donji, type Gornji, jePloca, jeVisok, type Kuhinja, type Mjesto } from '../kuhinja/model.ts'

export type Materijal = 'korpus' | 'dekor' | 'dekorGore' | 'ledja' | 'sanduk' | 'ploca' | 'obloga' | 'maska' | 'sokla'
export type ImeDijela =
  | 'bok'
  | 'dno'
  | 'plafon'
  | 'veznik'
  | 'ledja'
  | 'polica'
  | 'stalna'
  | 'pregrada'
  | 'ladicaDno'
  | 'ladicaLedja'
  | 'zavrsni'
  | 'popuna'
  | 'poledjina'
  | 'sokla'
  | 'maska'
  | 'ploca'
  | 'bokPloce'
  | 'obloga'
export type Dio = {
  ime: ImeDijela
  a: number
  b: number
  d: number
  kom: number
  mat: Materijal
  /** Koliko dužih i koliko kraćih ivica dobija kant. */
  kant: [number, number]
  /** L oblik: kvadrat koji se isiječe iz ugla. */
  izrez?: number
}
export type ImeOkova =
  | 'sarka'
  | 'ladicaPlitka'
  | 'ladicaDuboka'
  | 'uljarnik'
  | 'kante'
  | 'izvlacnaOstava'
  | 'podizac'
  | 'nogice'
  | 'nosaciPolica'
  | 'nosaciVisecih'
  | 'rucka'
  | 'zlijeb'
export type Okov = { ime: ImeOkova; kom: number; mm?: number }
export type FrontDio = { visina: number; sirina: number; tip: Front['tip']; gore: boolean; sarke: number }
export type ImeNapomene = 'masina' | 'frizider' | 'rerna' | 'bezLedja' | 'napa' | 'ugaoni' | 'vidljivBok' | 'popuna'
/** Linije korpusa za crtež: donje ivice polica i sanduci ladica, od poda. */
export type Crtez = {
  police: number[]
  stalne: number[]
  ladice: { x0: number; x1: number; y: number; h: number }[]
  mehanizam: boolean
  otvoren: boolean
  nisa: [number, number] | null
}
export type Pozicija = {
  oznaka: string
  mjesto: Mjesto
  vrsta: Donji['vrsta'] | Gornji['vrsta']
  gore: boolean
  /** Redni broj u nizu i ivice viđene spreda, u milimetrima od lijevog kraja. */
  i: number
  x0: number
  x1: number
  y0: number
  sirina: number
  visina: number
  dubina: number
  dijelovi: Dio[]
  okov: Okov[]
  fronti: FrontDio[]
  napomene: ImeNapomene[]
  crtez: Crtez
}
export type Izrez = { sta: 'sudopera' | 'ploca'; x: number; sirina: number; dubina: number; odIvice: number }
export type KomadPloce = {
  oznaka: string
  mjesto: Mjesto
  duzina: number
  dubina: number
  izrezi: Izrez[]
  spoj: 'lijevo' | 'desno' | null
}
export type Prikljucak = {
  sta: 'voda' | 'odvod' | 'struja' | 'strujaPloce' | 'odvodNape'
  za: Pozicija['vrsta']
  oznaka: string
  mjesto: Mjesto
  x: number
  y: number
}
export type Izrada = {
  pozicije: Pozicija[]
  /** Dijelovi koji ne pripadaju jednom elementu. */
  zajednicki: { mjesto: Mjesto; dio: Dio }[]
  ploce: KomadPloce[]
  prikljucci: Prikljucak[]
  zlijeb: number
}

const mm = (m: number) => Math.round(m * 1000)
const T = I.iverica
const brojSarki = (h: number) => 2 + I.sarke.filter((x) => h > x).length

/** Širina otvora za ploču za kuvanje i dubina, iste kao na slici. */
const izrezPloce = (sirina: number) => (sirina >= 800 ? 750 : 560)
export function izrezSudopere(k: Kuhinja, sirina: number): Omit<Izrez, 'x' | 'sta'> {
  if (k.izbor.sudopera === 'keramicka') return { sirina: Math.min(760, sirina - 30), dubina: 507, odIvice: 0 }
  if (k.izbor.sudopera === 'dvostruka' && sirina >= 750)
    return { sirina: Math.min(760, sirina - 80), dubina: 370, odIvice: 117 }
  return { sirina: Math.min(540, sirina - 100), dubina: 370, odIvice: 117 }
}

type Ulaz = { W: number; H: number; D: number; y0: number; dekor: Materijal; vidljivi: number }
/** Bokovi, dno i leđa: dno i veznici stoje između bokova. */
function korpus(u: Ulaz, gornji: 'plafon' | 'veznici', ledja: boolean): Dio[] {
  const d = u.D - I.ledja
  const bok = (mat: Materijal, kom: number): Dio => ({ ime: 'bok', a: u.H, b: d, d: T, kom, mat, kant: [1, 0] })
  const r: Dio[] = []
  if (u.vidljivi < 2) r.push(bok('korpus', 2 - u.vidljivi))
  if (u.vidljivi) r.push(bok(u.dekor, u.vidljivi))
  const sirina = u.W - 2 * T
  r.push({ ime: 'dno', a: sirina, b: d, d: T, kom: 1, mat: 'korpus', kant: [1, 0] })
  if (gornji === 'plafon') r.push({ ime: 'plafon', a: sirina, b: d, d: T, kom: 1, mat: 'korpus', kant: [1, 0] })
  else r.push({ ime: 'veznik', a: sirina, b: I.veznik, d: T, kom: 2, mat: 'korpus', kant: [1, 0] })
  if (ledja)
    r.push({
      ime: 'ledja',
      a: u.H - I.ledjaKrace,
      b: u.W - I.ledjaKrace,
      d: I.ledja,
      kom: 1,
      mat: 'ledja',
      kant: [0, 0],
    })
  return r
}
const police = (u: Ulaz, kom: number): Dio[] =>
  kom
    ? [
        {
          ime: 'polica',
          a: u.W - 2 * T - I.policaKraca,
          b: u.D - I.ledja - I.policaPlica,
          d: T,
          kom,
          mat: 'korpus',
          kant: [1, 0],
        },
      ]
    : []
const stalne = (u: Ulaz, kom: number): Dio[] =>
  kom ? [{ ime: 'stalna', a: u.W - 2 * T, b: u.D - I.ledja, d: T, kom, mat: 'korpus', kant: [1, 0] }] : []
function ladica(svijetla: number, duboka: boolean): { dijelovi: Dio[]; okov: Okov } {
  const L = I.ladica
  const dio = (ime: ImeDijela, a: number, b: number): Dio => ({
    ime,
    a,
    b,
    d: L.debljina,
    kom: 1,
    mat: 'sanduk',
    kant: [0, 0],
  })
  return {
    dijelovi: [
      dio('ladicaDno', svijetla - L.dnoUze, L.duzina - L.dnoKrace),
      dio('ladicaLedja', svijetla - L.ledjaUza, duboka ? L.duboka : L.plitka),
    ],
    okov: { ime: duboka ? 'ladicaDuboka' : 'ladicaPlitka', kom: 1, mm: L.duzina },
  }
}
/** Otvoreni element je cio u boji frontova i ide do ivice fronta. */
function otvoreni(u: Ulaz, nivoa: number): Dio[] {
  const s = u.W - 2 * T
  const p = (ime: ImeDijela, a: number, b: number, kom: number): Dio => ({
    ime,
    a,
    b,
    d: T,
    kom,
    mat: u.dekor,
    kant: [1, 0],
  })
  const r = [p('bok', u.H, u.D, 2), p('dno', s, u.D, 1), p('plafon', s, u.D, 1), p('ledja', u.H - 2 * T, s, 1)]
  if (nivoa) r.push(p('polica', s - I.policaKraca, u.D - T - 10, nivoa))
  return r
}
const L_OBLIK = (strana: number, dubina: number): Dio[] => {
  const a = strana - T - I.ledja
  const izrez = strana - dubina - T
  return [
    { ime: 'dno', a, b: a, d: T, kom: 1, mat: 'korpus', kant: [0, 0], izrez },
    { ime: 'polica', a: a - 10, b: a - 10, d: T, kom: 1, mat: 'korpus', kant: [0, 0], izrez: izrez + 10 },
  ]
}

/** Krajevi elementa koji se vide jer pored njih, iznad ploče, nema ničega iste visine. */
function vidljiviBokovi(o: Okvir, e: Komad<Donji>) {
  if (!jeVisok(e.vrsta)) return 0
  return [e.a, e.b].filter((x) =>
    o.donji.some(
      (q) => !jeVisok(q.vrsta) && q.vrsta !== 'praznina' && (Math.abs(q.a - x) < 1e-3 || Math.abs(q.b - x) < 1e-3),
    ),
  ).length
}

function donji(k: Kuhinja, o: Okvir, e: Komad<Donji>): Omit<Pozicija, 'oznaka' | 'mjesto' | 'i' | 'x0' | 'x1'> {
  const v = e.vrsta
  const u = uslovi(k, o, e, false)
  const W = e.sirina * 10
  const visok = jeVisok(v)
  const vidljivi = vidljiviBokovi(o, e)
  const U: Ulaz = {
    W,
    H: visok ? u.vrh - I.sokla.visina : I.donji.visina,
    D: I.donji.dubina,
    y0: I.sokla.visina,
    dekor: 'dekor',
    vidljivi,
  }
  const F = frontoviDonjeg(v, e.sirina, u)
  const crtez: Crtez = { police: [], stalne: [], ladice: [], mehanizam: false, otvoren: false, nisa: null }
  const okov: Okov[] = [{ ime: 'nogice', kom: W > 900 ? 6 : 4 }]
  const napomene: ImeNapomene[] = []
  let dijelovi: Dio[] = []
  const svijetla = W - 2 * T
  const uzLadicu = (f: Front, sirina = svijetla, plitka = false) => {
    const duboka = !plitka && f.y1 - f.y0 >= I.ladica.dubokaOd
    const l = ladica(sirina, duboka)
    dijelovi.push(...l.dijelovi)
    okov.push(l.okov)
    const s = (W - sirina) / 2
    crtez.ladice.push({ x0: s, x1: W - s, y: f.y0 + 35, h: duboka ? I.ladica.duboka : I.ladica.plitka })
  }
  const nivoi = policeDonjeg(v, e.sirina, u.vrh)
  switch (v) {
    case 'ladice':
    case 'tri-ladice':
    case 'ploca':
      dijelovi = korpus(U, 'veznici', true)
      // ispod ploče za kuvanje gornja ladica je plitka, da joj uređaj ne smeta
      for (const [q, f] of F.entries()) uzLadicu(f, svijetla, v === 'ploca' && q === 1)
      break
    case 'ladica-vrata':
      dijelovi = [...korpus(U, 'veznici', true), ...police(U, nivoi.length)]
      crtez.police = nivoi
      for (const f of F) if (f.tip === 'ladica') uzLadicu(f)
      break
    case 'vrata':
      dijelovi = [...korpus(U, 'veznici', true), ...police(U, nivoi.length)]
      crtez.police = nivoi
      break
    case 'sudopera':
      dijelovi = korpus(U, 'veznici', false)
      napomene.push('bezLedja')
      break
    case 'flase':
    case 'otpad':
      dijelovi = korpus(U, 'veznici', true)
      okov.push({ ime: v === 'flase' ? 'uljarnik' : 'kante', kom: 1, mm: W })
      crtez.mehanizam = true
      break
    case 'police':
      U.D = mm(DUB) - I.izaDonjih
      dijelovi = otvoreni(U, nivoi.length)
      crtez.police = nivoi
      crtez.otvoren = true
      break
    case 'masina':
      okov.length = 0
      napomene.push('masina')
      break
    case 'popuna':
      okov.length = 0
      napomene.push('popuna')
      break
    case 'ploca-rerna': {
      dijelovi = [...korpus(U, 'veznici', false), ...stalne(U, 1)]
      const uz = (svijetla - I.rernaNisa.sirina) / 2
      const f = F.find((x) => x.tip === 'ladica')
      if (uz >= T)
        dijelovi.push({ ime: 'pregrada', a: U.H - 2 * T, b: U.D - I.ledja, d: T, kom: 2, mat: 'korpus', kant: [1, 0] })
      if (f) uzLadicu(f, uz >= T ? I.rernaNisa.sirina : svijetla, true)
      crtez.stalne = [265 - T]
      crtez.nisa = [265, 265 + I.rernaNisa.visina]
      napomene.push('rerna')
      break
    }
    case 'ugaoni': {
      // korpus ide 20 mm od zida, kao i susjedni
      const strana = W - I.izaDonjih
      const [dno, polica] = L_OBLIK(strana, U.D) as [Dio, Dio]
      dijelovi = [
        { ime: 'bok', a: U.H, b: U.D - I.ledja, d: T, kom: 2, mat: 'korpus', kant: [1, 0] },
        dno,
        polica,
        { ime: 'veznik', a: strana - T - I.ledja, b: I.veznik, d: T, kom: 2, mat: 'korpus', kant: [1, 0] },
        { ime: 'ledja', a: strana - 2, b: U.H - I.ledjaKrace, d: I.ledja, kom: 1, mat: 'ledja', kant: [0, 0] },
        {
          ime: 'ledja',
          a: strana - I.ledja - 2,
          b: U.H - I.ledjaKrace,
          d: I.ledja,
          kom: 1,
          mat: 'ledja',
          kant: [0, 0],
        },
      ]
      crtez.police = nivoi
      okov[0] = { ime: 'nogice', kom: 6 }
      napomene.push('ugaoni')
      break
    }
    case 'frizider': {
      dijelovi = korpus(U, 'plafon', false)
      const polica = I.sokla.visina + T + I.frizider.nisa
      if (polica < u.vrh - 150) {
        dijelovi.push(...stalne(U, 1))
        crtez.stalne = [polica]
      }
      crtez.nisa = [I.sokla.visina + T, Math.min(polica, u.vrh - T)]
      napomene.push('frizider')
      break
    }
    case 'rerna': {
      const [r0, r1] = RERNA_VISOKA
      dijelovi = [...korpus(U, 'plafon', false), ...stalne(U, 2), ...police(U, nivoi.length)]
      crtez.stalne = [Math.round(r0) - T, Math.round(r1) + 2]
      crtez.police = nivoi
      crtez.nisa = [Math.round(r0), Math.round(r1) + 2]
      napomene.push('rerna')
      break
    }
    case 'izvlacna':
      dijelovi = korpus(U, 'plafon', true)
      okov.push({ ime: 'izvlacnaOstava', kom: 1, mm: W })
      crtez.mehanizam = true
      break
    case 'ostava':
    case 'metle': {
      const s = v === 'metle' ? nivoi : nivoi.filter((y) => y === 850)
      crtez.stalne = s
      crtez.police = nivoi.filter((y) => !s.includes(y))
      dijelovi = [...korpus(U, 'plafon', true), ...stalne(U, s.length), ...police(U, crtez.police.length)]
      break
    }
  }
  if (vidljivi && dijelovi.length) napomene.push('vidljivBok')
  // između dva visoka bez ručki ide uspravan žlijeb, pa su frontovi za toliko uži
  const j = o.donji.indexOf(e)
  const uz = [j - 1, j + 1].filter((q) => jeVisok(o.donji[q]?.vrsta ?? '')).length
  const uze = visok && k.izbor.rucka === 'zlijeb' ? uz * USPRAVNI_ZLIJEB : 0
  const fronti = uFronte(F, false, uze)
  if (v === 'ugaoni') fronti.push(...fronti.map((f) => ({ ...f })))
  return {
    vrsta: v,
    gore: false,
    y0: v === 'popuna' || v === 'masina' ? 95 : U.y0,
    sirina: W,
    visina: v === 'popuna' || v === 'masina' ? 767 : U.H,
    dubina: v === 'popuna' ? I.front : v === 'ugaoni' ? W - I.izaDonjih : U.D,
    dijelovi: spojeni(dijelovi),
    okov: saOkovom(k, okov, fronti, crtez, v),
    fronti,
    napomene,
    crtez,
  }
}

function gornji(k: Kuhinja, o: Okvir, e: Komad<Gornji>): Omit<Pozicija, 'oznaka' | 'mjesto' | 'i' | 'x0' | 'x1'> {
  const v = e.vrsta
  const u = uslovi(k, o, e, true)
  const W = e.sirina * 10
  const U: Ulaz = { W, H: u.vrh - DNO_VISECIH, D: I.viseci.dubina, y0: DNO_VISECIH, dekor: 'dekorGore', vidljivi: 0 }
  const F = frontoviGornjeg(v, e.sirina, u)
  const nivoi = policeGornjeg(v, u.vrh)
  const crtez: Crtez = { police: nivoi, stalne: [], ladice: [], mehanizam: false, otvoren: false, nisa: null }
  const okov: Okov[] = [{ ime: 'nosaciVisecih', kom: 2 }]
  const napomene: ImeNapomene[] = []
  let dijelovi: Dio[] = []
  if (v === 'popuna') {
    okov.length = 0
    napomene.push('popuna')
  } else if (v === 'police-gore') {
    U.D = mm(DUB_G)
    dijelovi = otvoreni(U, nivoi.length)
    crtez.otvoren = true
  } else if (v === 'ugaoni') {
    const [dno, polica] = L_OBLIK(W, U.D) as [Dio, Dio]
    dijelovi = [
      { ime: 'bok', a: U.H, b: U.D - I.ledja, d: T, kom: 2, mat: 'korpus', kant: [1, 0] },
      dno,
      { ...dno, ime: 'plafon' },
      { ...polica, kom: nivoi.length },
      { ime: 'ledja', a: U.H - I.ledjaKrace, b: W - 2, d: I.ledja, kom: 1, mat: 'ledja', kant: [0, 0] },
      { ime: 'ledja', a: U.H - I.ledjaKrace, b: W - I.ledja - 2, d: I.ledja, kom: 1, mat: 'ledja', kant: [0, 0] },
    ].filter((d) => d.kom) as Dio[]
    okov[0] = { ime: 'nosaciVisecih', kom: 4 }
    napomene.push('ugaoni')
  } else {
    dijelovi = [...korpus(U, 'plafon', true), ...police(U, nivoi.length)]
    if (v === 'napa') napomene.push('napa')
    if (v === 'podizna') {
      okov.push({ ime: 'podizac', kom: F.length })
      crtez.mehanizam = true
    }
  }
  const fronti = uFronte(F, true)
  if (v === 'ugaoni') fronti.push(...fronti.map((f) => ({ ...f })))
  return {
    vrsta: v,
    gore: true,
    y0: DNO_VISECIH,
    sirina: W,
    visina: U.H,
    dubina: v === 'popuna' ? I.front : v === 'ugaoni' ? W : U.D,
    dijelovi: spojeni(dijelovi),
    okov: saOkovom(k, okov, fronti, crtez, v),
    fronti,
    napomene,
    crtez,
  }
}
/** Koliko front uzmiče za prste između dva visoka. */
const USPRAVNI_ZLIJEB = 15
const uFronte = (F: Front[], gore: boolean, uze = 0): FrontDio[] =>
  F.filter((f) => f.tip !== 'rerna').map((f) => {
    const visina = Math.round(f.y1 - f.y0 - ZAZOR)
    return {
      visina,
      sirina: Math.floor(f.x1 - f.x0 - ZAZOR - uze),
      tip: f.tip,
      gore,
      sarke: f.tip === 'lijevo' || f.tip === 'desno' ? brojSarki(visina) : 0,
    }
  })
function saOkovom(k: Kuhinja, okov: Okov[], fronti: FrontDio[], c: Crtez, v: string): Okov[] {
  const r = [...okov]
  const sarki = fronti.reduce((s, f) => s + f.sarke, 0)
  if (sarki) r.push({ ime: 'sarka', kom: sarki })
  if (c.police.length) r.push({ ime: 'nosaciPolica', kom: 4 * c.police.length })
  const rucki = v === 'izvlacna' ? 1 : fronti.filter((f) => f.tip !== 'fiksno').length
  if (rucki && k.izbor.rucka !== 'zlijeb') r.push({ ime: 'rucka', kom: rucki })
  return zbirno(r, (x) => `${x.ime}|${x.mm ?? ''}`)
}
const zbirno = <E extends { kom: number }>(sve: readonly E[], kljuc: (e: E) => string): E[] => {
  const m = new Map<string, E>()
  for (const e of sve) {
    const i = m.get(kljuc(e))
    if (i) i.kom += e.kom
    else m.set(kljuc(e), { ...e })
  }
  return [...m.values()]
}
const kljucDijela = (d: Dio) => [d.mat, d.ime, d.a, d.b, d.d, d.kant.join(), d.izrez ?? ''].join('|')
const spojeni = (d: Dio[]) => zbirno(d, kljucDijela)

const uzZid = (k: Kuhinja, o: Okvir, x: number) => {
  const vodoravno = Math.abs(o.x[0]) > 0.5
  const p = vodoravno ? o.o[0] + o.x[0] * x : o.o[2] + o.x[2] * x
  return p < 0.01 || p > (vodoravno ? k.prostor.sirina : k.prostor.dubina) / 100 - 0.01
}
/** Susjedni elementi koji zadovoljavaju uslov, kao neprekidni dijelovi. */
const dijeliNiz = (e: { a: number; b: number }[]) => {
  const r: { a: number; b: number }[] = []
  for (const x of [...e].sort((p, q) => p.a - q.a)) {
    const z = r.at(-1)
    if (z && Math.abs(z.b - x.a) < 1e-3) z.b = x.b
    else r.push({ a: x.a, b: x.b })
  }
  return r
}

export function izracunaj(k: Kuhinja): Izrada {
  const O = okviri(k)
  const vrh = mm(vrhKuhinje(k.prostor.visina))
  const plafon = k.prostor.visina * 10
  const pozicije: Pozicija[] = []
  const zajednicki: Izrada['zajednicki'] = []
  const ploce: KomadPloce[] = []
  const prikljucci: Prikljucak[] = []
  const broj: Record<string, number> = {}
  const nova = (slovo: string) => {
    broj[slovo] = (broj[slovo] ?? 0) + 1
    return `${slovo}${broj[slovo]}`
  }
  let zlijeb = 0
  for (const o of O) {
    const mjesto = o.niz.mjesto
    const dodaj = (e: Komad<Donji> | Komad<Gornji>, slovo: string, p: ReturnType<typeof donji>) =>
      pozicije.push({ ...p, oznaka: nova(slovo), mjesto, i: e.i, x0: mm(e.a), x1: mm(e.b) })
    for (const e of o.donji)
      if (e.vrsta !== 'praznina') dodaj(e, e.vrsta === 'popuna' ? 'P' : jeVisok(e.vrsta) ? 'V' : 'D', donji(k, o, e))
    for (const e of o.gornji) if (e.vrsta !== 'praznina') dodaj(e, e.vrsta === 'popuna' ? 'P' : 'G', gornji(k, o, e))

    const dio = (d: Omit<Dio, 'kom'> & { kom?: number }) => zajednicki.push({ mjesto, dio: { kom: 1, ...d } })
    // ---------- radna ploča, bočne ploče i obloga ----------
    for (const p of dijeloviPloce(k, o)) {
      const [od, doo] = [mm(p.od), mm(p.do)]
      const dubina = I.ploca.dubina + (o.ostrvo ? mm(OSTRVO_IZA) : 0)
      const izrezi: Izrez[] = []
      for (const e of o.donji) {
        if ((e.a + e.b) / 2 < p.a || (e.a + e.b) / 2 > p.b) continue
        const x = mm((e.a + e.b) / 2) - od
        const W = e.sirina * 10
        if (e.vrsta === 'sudopera') izrezi.push({ sta: 'sudopera', x, ...izrezSudopere(k, W) })
        if (jePloca(e.vrsta))
          izrezi.push({ sta: 'ploca', x, sirina: izrezPloce(W), dubina: 490, odIvice: I.ploca.izrezOdIvice })
      }
      const komad: KomadPloce = {
        oznaka: nova('R'),
        mjesto,
        duzina: doo - od,
        dubina,
        izrezi,
        spoj: o.ugao && od === I.ploca.dubina ? 'lijevo' : o.ugao && doo < mm(o.duzina) - 300 ? 'desno' : null,
      }
      ploce.push(komad)
      dio({ ime: 'ploca', a: komad.duzina, b: dubina, d: I.ploca.debljina, mat: 'ploca', kant: [0, 0] })
      zlijeb += komad.duzina
      if (o.ostrvo) {
        dio({ ime: 'bokPloce', a: mm(PLOCA_V), b: dubina, d: I.ploca.debljina, kom: 2, mat: 'ploca', kant: [0, 0] })
        const n = Math.max(2, Math.round((p.b - p.a) / 0.62))
        dio({
          ime: 'poledjina',
          a: 802,
          b: Math.floor(mm(p.b - p.a) / n) - ZAZOR,
          d: I.front,
          kom: n,
          mat: 'dekor',
          kant: [2, 2],
        })
        dio({ ime: 'sokla', a: mm(p.b - p.a) - 42, b: I.sokla.visina, d: T, mat: 'sokla', kant: [0, 0] })
      } else {
        const slobodnih = [p.lijevo, p.desno].filter(Boolean).length
        if (slobodnih)
          dio({ ime: 'zavrsni', a: 900, b: mm(DUB), d: I.front, kom: slobodnih, mat: 'dekor', kant: [1, 1] })
        dio({ ime: 'obloga', a: komad.duzina, b: DNO_VISECIH - mm(PLOCA_V), d: I.obloga, mat: 'obloga', kant: [0, 0] })
      }
    }
    // ---------- sokla ----------
    const naPodu = o.donji.filter((e) => e.vrsta !== 'praznina').map((e) => ({ a: e.a, b: e.b }))
    if (o.ugao === 'lijevo') naPodu.push({ a: DUB - I.sokla.uvucena / 1000, b: 0.9 })
    if (o.ugao === 'desno') naPodu.push({ a: o.duzina - 0.9, b: o.duzina - DUB + I.sokla.uvucena / 1000 })
    for (const s of dijeliNiz(naPodu))
      dio({ ime: 'sokla', a: mm(s.b - s.a) - (o.ostrvo ? 42 : 0), b: I.sokla.visina, d: T, mat: 'sokla', kant: [0, 0] })
    // ---------- završni bokovi visokih i visećih, i maska ----------
    const visoki = o.donji.filter((e) => jeVisok(e.vrsta))
    const viseci = o.gornji.filter((e) => e.vrsta !== 'praznina').map((e) => ({ a: e.a, b: e.b }))
    if (o.ugaoGore) viseci.push(o.ugao === 'lijevo' ? { a: 0, b: 0.9 } : { a: o.duzina - 0.9, b: o.duzina })
    const krajevi = (e: { a: number; b: number }[]) => dijeliNiz(e).flatMap((g) => [g.a, g.b])
    const dodiruje = (e: { a: number; b: number }[], x: number) =>
      e.some((q) => Math.abs(q.a - x) < 1e-3 || Math.abs(q.b - x) < 1e-3)
    const bokV = krajevi(visoki).filter((x) => !uzZid(k, o, x) && slobodanBok(o, x)).length
    if (bokV) dio({ ime: 'zavrsni', a: vrh, b: mm(DUB), d: I.front, kom: bokV, mat: 'dekor', kant: [1, 1] })
    const bokG = krajevi(viseci).filter((x) => !uzZid(k, o, x) && !dodiruje(visoki, x)).length
    if (bokG)
      dio({ ime: 'zavrsni', a: vrh - DNO_VISECIH, b: mm(DUB_G), d: I.front, kom: bokG, mat: 'dekorGore', kant: [1, 2] })
    if (plafon - vrh > 30 && !o.ostrvo)
      for (const g of dijeliNiz([...visoki, ...viseci]))
        dio({ ime: 'maska', a: mm(g.b - g.a), b: plafon - vrh, d: T, mat: 'maska', kant: [0, 0] })
    zlijeb += o.donji
      .filter((e) => ['ladice', 'tri-ladice', 'ladica-vrata', 'ploca'].includes(e.vrsta))
      .reduce((s, e) => s + e.sirina * 10, 0)
  }
  // ---------- priključci ----------
  const P = I.prikljucci
  for (const p of pozicije) {
    const x = (p.x0 + p.x1) / 2
    const u = (sta: Prikljucak['sta'], y: number, dx = 0) =>
      prikljucci.push({ sta, za: p.vrsta, oznaka: p.oznaka, mjesto: p.mjesto, x: Math.round(x + dx), y })
    if (p.vrsta === 'sudopera') {
      u('voda', P.voda, -75)
      u('odvod', P.odvod)
      u('struja', P.struja, Math.min(180, p.sirina / 2 - 60))
    } else if (jePloca(p.vrsta)) u('strujaPloce', P.strujaPloce)
    else if (p.vrsta === 'rerna') u('struja', P.strujaRerne)
    else if (p.vrsta === 'frizider') u('struja', Math.min(P.strujaFrizidera, vrh - 100))
    else if (p.vrsta === 'napa') {
      u('struja', Math.min(P.strujaNape, vrh - 200), -150)
      u('odvodNape', Math.min(P.odvodNape, vrh - 100))
    }
  }
  return { pozicije, zajednicki, ploce, prikljucci, zlijeb: k.izbor.rucka === 'zlijeb' ? zlijeb : 0 }
}
/** Bok visokog koji ne dodiruje donje sa pločom: njemu treba posebna ploča do poda. */
const slobodanBok = (o: Okvir, x: number) =>
  !o.donji.some(
    (e) => !jeVisok(e.vrsta) && e.vrsta !== 'praznina' && (Math.abs(e.a - x) < 1e-3 || Math.abs(e.b - x) < 1e-3),
  )

/** Krojna lista: isti komadi zajedno, sa oznakama elemenata na koje idu. */
export type RedKrojne = Dio & { oznake: string[] }
export function krojna(x: Izrada): RedKrojne[] {
  const m = new Map<string, RedKrojne>()
  const dodaj = (d: Dio, oznaka: string | null) => {
    const q = m.get(kljucDijela(d)) ?? { ...d, kom: 0, oznake: [] }
    q.kom += d.kom
    if (oznaka && !q.oznake.includes(oznaka)) q.oznake.push(oznaka)
    m.set(kljucDijela(d), q)
  }
  for (const p of x.pozicije) for (const d of p.dijelovi) dodaj(d, p.oznaka)
  for (const { dio } of x.zajednicki) dodaj(dio, null)
  const red: Materijal[] = ['korpus', 'dekor', 'dekorGore', 'sanduk', 'ledja', 'sokla', 'maska', 'ploca', 'obloga']
  return [...m.values()].sort(
    (a, b) => red.indexOf(a.mat) - red.indexOf(b.mat) || a.ime.localeCompare(b.ime) || b.a - a.a || b.b - a.b,
  )
}
export type RedFronta = FrontDio & { kom: number; oznake: string[] }
export function frontovi(x: Izrada): RedFronta[] {
  const m = new Map<string, RedFronta>()
  for (const p of x.pozicije)
    for (const f of p.fronti) {
      const kljuc = [f.gore, f.visina, f.sirina, f.tip].join()
      const q = m.get(kljuc) ?? { ...f, kom: 0, oznake: [] }
      q.kom++
      if (!q.oznake.includes(p.oznaka)) q.oznake.push(p.oznaka)
      m.set(kljuc, q)
    }
  return [...m.values()].sort((a, b) => Number(a.gore) - Number(b.gore) || b.visina - a.visina || b.sirina - a.sirina)
}
export const sviOkovi = (x: Izrada): Okov[] => {
  const r = zbirno(
    x.pozicije.flatMap((p) => p.okov),
    (o) => `${o.ime}|${o.mm ?? ''}`,
  )
  if (x.zlijeb) r.push({ ime: 'zlijeb', kom: 1, mm: x.zlijeb })
  return r
}
