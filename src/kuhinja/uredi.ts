// Izmjene koje kupac radi rukom: dužina zida, pomjeranje, dodavanje, zamjena i uklanjanje elementa.
// Zbir širina ostaje tačno dužina niza (FR-012), a viseći prate donje dok ih kupac sam ne uredi.

import { uGranicama } from './link.ts'
import {
  DOZVOLJENE,
  DOZVOLJENE_GORE,
  type Donji,
  duzinaZida,
  type Element,
  type Gornji,
  GRANICE,
  jeProlazan,
  type Kuhinja,
  type Mjesto,
  type Niz,
  type Otvor,
  POPUNA_DO,
  type Prostor,
  STANDARDNE,
  type Uredjaj,
  type VrstaDonjeg,
  type VrstaGornjeg,
  zbir,
} from './model.ts'
import { type Gdje, provjeri } from './pravila.ts'
import { gornjiStaju, gornjiZa, type Komad, komadi, type Nacin } from './raspored/niz.ts'
import { type Promjena, type Razlog, slozi, type Zahtjev } from './raspored/oblici.ts'

export type Potez = { kuhinja: Kuhinja; gdje: Gdje }

export const nizNa = (k: Kuhinja, m: Mjesto) => k.nizovi.find((n) => n.mjesto === m)
export const elementNa = (k: Kuhinja, g: Gdje): Element | undefined => {
  const n = nizNa(k, g.mjesto)
  return (g.gore ? n?.gornji : n?.donji)?.[g.i]
}
/** Ko prvi preuzima razliku u širini. */
const NOSI = new Set<string>([
  'ladice',
  'vrata',
  'tri-ladice',
  'ladica-vrata',
  'police',
  'ostava',
  'viseci',
  'police-gore',
  'podizna',
])
const samNosi = (v: VrstaDonjeg) => v !== 'ostava' && NOSI.has(v)
const ukupno = (k: Kuhinja) => provjeri(k).length

/** Dvije praznine jedna do druge su isto što i jedna. */
const spojeno = (g: readonly Gornji[]) => {
  const r: Gornji[] = []
  for (const e of g) {
    const z = r[r.length - 1]
    if (e.vrsta === 'praznina' && z?.vrsta === 'praznina') z.sirina += e.sirina
    else r.push({ ...e })
  }
  return JSON.stringify(r)
}
/** Viseći nisu onakvi kakve bi sajt sam složio, dakle kupac ih je mijenjao. */
export const rucniGornji = (k: Kuhinja, m: Mjesto) => {
  const n = nizNa(k, m)
  return !!n && m !== 'ostrvo' && spojeno(n.gornji) !== spojeno(gornjiZa(k, n))
}
/** Gornji red podijeljen onim što stoji: između dva takva mjesta viseći se slobodno redaju. */
const dionice = (k: Kuhinja, n: Niz, gornji: readonly Gornji[]) => {
  const r: { e: Gornji[]; do: Gornji | null }[] = [{ e: [], do: null }]
  for (const x of komadi(k, n, gornji)) {
    const z = r[r.length - 1] as (typeof r)[number]
    if (!x.stoji) z.e.push(x.e)
    else {
      z.do = x.e
      r.push({ e: [], do: null })
    }
  }
  return r
}
/** Viseći koje je kupac uredio zadrže redoslijed i vrstu i kad se donji promijene; null kad je zid drugačije podijeljen. */
function prilagodi(k: Kuhinja, stari: Niz, novi: Niz, sami: Gornji[]): Gornji[] | null {
  if (gornjiStaju(k, novi, stari.gornji)) return stari.gornji
  const [moji, prije, sada] = [
    dionice(k, stari, stari.gornji),
    dionice(k, stari, gornjiZa(k, stari)),
    dionice(k, novi, sami),
  ]
  const stoji = (d: typeof moji) => d.map((x) => x.do?.vrsta ?? '').join()
  if (stoji(moji) !== stoji(sada) || stoji(prije) !== stoji(sada)) return null
  const r = sada.flatMap((s, i) => {
    const m = moji[i]?.e ?? []
    const isto = spojeno(m) === spojeno(prije[i]?.e ?? [])
    const e = isto || !m.length ? s.e : (uklopi(m, zbir(s.e)) ?? s.e)
    return s.do ? [...e, s.do] : e
  })
  return gornjiStaju(k, novi, r) ? r : null
}
const saDonjim = (k: Kuhinja, n: Niz, donji: Donji[]): Kuhinja => {
  const novi: Niz = { ...n, donji }
  // viseći koje je kupac sam uredio ostaju dok god staju
  const stari = nizNa(k, n.mjesto)
  const sami = gornjiZa(k, novi)
  novi.gornji = (stari && rucniGornji(k, n.mjesto) && prilagodi(k, stari, novi, sami)) || sami
  return { ...k, nizovi: k.nizovi.map((x) => (x.mjesto === n.mjesto ? novi : x)) }
}
/** Spisak uređaja prati ono što je stvarno u kuhinji; napa se bira posebno. */
const uskladi = (k: Kuhinja): Kuhinja => {
  const d = new Set(k.nizovi.flatMap((n) => n.donji.map((e) => e.vrsta)))
  const ima: Record<Uredjaj, boolean> = {
    frizider: d.has('frizider'),
    rerna: d.has('rerna') || d.has('ploca-rerna'),
    ploca: d.has('ploca') || d.has('ploca-rerna'),
    napa: k.uredjaji.vrste.includes('napa'),
    masina: d.has('masina'),
  }
  const vrste = (Object.keys(ima) as Uredjaj[]).filter((u) => ima[u])
  return { ...k, uredjaji: { ...k.uredjaji, vrste } }
}

// ---------- isti redoslijed, druge širine ----------
type Rjesenje = { c: number; donji: Donji[] }

/** Sve najbolje podjele dužine za zadati redoslijed; ostatak do 29 cm je popuna. */
function podjele(red: Donji[], duzina: number): Rjesenje[] {
  // jedna popuna je promjenljiva, ostale zadržavaju mjeru
  const najveca = red.reduce(
    (n, e, i) => (e.vrsta === 'popuna' && (n < 0 || e.sirina > (red[n] as Donji).sirina) ? i : n),
    -1,
  )
  const stara = najveca >= 0 ? (red[najveca] as Donji).sirina : 0
  const e = red.filter((_, i) => i !== najveca)
  type Cvor = { c: number; s: number; iz: Cvor | null }
  let sada = new Map<number, Cvor>([[0, { c: 0, s: 0, iz: null }]])
  for (const x of e) {
    // kupčeva mjera je uvijek jedna od mogućih, i kad nije standardna
    const moguce = [...new Set([x.sirina, ...(STANDARDNE[x.vrsta] ?? [])])]
    const teze = samNosi(x.vrsta) ? 1 : 2.5
    const svoja = !!STANDARDNE[x.vrsta] && !STANDARDNE[x.vrsta]?.includes(x.sirina)
    const dalje = new Map<number, Cvor>()
    for (const [zbir, cv] of sada)
      for (const s of moguce) {
        const z = zbir + s
        if (z > duzina) continue
        const c = cv.c + Math.abs(s - x.sirina) * teze + (s !== x.sirina && svoja ? SVOJA_MJERA : 0)
        const b = dalje.get(z)
        if (!b || c < b.c) dalje.set(z, { c, s, iz: cv })
      }
    sada = dalje
  }
  const uz = najveca >= 0 ? [najveca] : mjestaPopune(e)
  const r: Rjesenje[] = []
  for (const [zbir, kraj] of sada) {
    const p = duzina - zbir
    if (p > POPUNA_DO) continue
    const donji: Donji[] = []
    for (let cv: Cvor | null = kraj, i = e.length - 1; cv?.iz; cv = cv.iz, i--)
      donji.unshift({ vrsta: (e[i] as Donji).vrsta, sirina: cv.s })
    const c = kraj.c + p + Math.abs(p - stara) * 0.2
    if (!p) r.push({ c, donji })
    else
      for (const [j, m] of uz.entries())
        r.push({ c: c + j, donji: donji.toSpliced(m, 0, { vrsta: 'popuna', sirina: p }) })
  }
  return r.sort((a, b) => a.c - b.c)
}
/** Popuna ide uz ugao ili uz zid, nikad usred niza. */
const mjestaPopune = (e: Donji[]) => {
  const prvi = e[0]?.vrsta === 'ugaoni' ? 1 : 0
  const zadnji = e.length > 1 && e[e.length - 1]?.vrsta === 'ugaoni' ? e.length - 1 : e.length
  return zadnji === prvi ? [prvi] : [zadnji, prvi]
}

/** Mjeru koju je kupac sam upisao sajt mijenja tek kad nema drugog načina. */
const SVOJA_MJERA = 15
const NAJVISE = 160
/** Od ponuđenih redoslijeda i širina uzima najsličniji koji ne pravi novo upozorenje; ako ga nema, najsličniji. */
function najslicnije(k: Kuhinja, n: Niz, redovi: { red: Donji[]; c: number }[], prije: number) {
  const sve = redovi
    .flatMap(({ red, c }) => podjele(red, n.duzina).map((r) => ({ c: r.c + c, donji: r.donji })))
    .sort((a, b) => a.c - b.c)
  let naj: { kuhinja: Kuhinja; losih: number } | null = null
  for (const { donji } of sve.slice(0, NAJVISE)) {
    const kuhinja = saDonjim(k, n, donji)
    if (!uGranicama(kuhinja)) continue
    const losih = ukupno(kuhinja)
    if (!naj || losih < naj.losih) naj = { kuhinja, losih }
    if (losih <= prije) break
  }
  return naj
}

const POSEBNI = new Set<string>(['flase', 'otpad', 'police', 'ladica-vrata', 'tri-ladice', 'izvlacna', 'metle'])

// ---------- dužina ----------
/** Najkraći i najduži niz koji se može zadati na tom mjestu. */
export function granice(k: Kuhinja, m: Mjesto): [number, number] {
  if (m === 'ostrvo') return [90, Math.max(90, Math.min(300, k.prostor.sirina - 150))]
  if (m === 0 || m === 2) return [...GRANICE.sirina]
  const n = nizNa(k, m)
  return [60, Math.min(500, GRANICE.dubina[1] - (n?.pocetak ?? 0))]
}
const uZidu = (o: Otvor, p: Prostor): Otvor | null => {
  const L = duzinaZida(p, o.zid)
  return o.sirina > L ? null : { ...o, od: Math.min(o.od, L - o.sirina) }
}
const uTacki = (t: Kuhinja['voda'], p: Prostor) => ({ ...t, od: Math.min(t.od, duzinaZida(p, t.zid)) })

export const nacinOd = (k: Kuhinja): Nacin => {
  const d = k.nizovi.flatMap((n) => n.donji)
  const broj = (v: VrstaDonjeg) => d.filter((e) => e.vrsta === v).length
  return broj('ladice') * 2 >= broj('vrata') ? 'ladice' : 'povoljno'
}
/** Zahtjev iz koga bi ista kuhinja bila složena iznova. */
export const zahtjevOd = (k: Kuhinja): Zahtjev => ({
  oblik: k.oblik,
  prostor: k.prostor,
  otvori: k.otvori,
  voda: k.voda,
  struja: k.struja,
  izbor: k.izbor,
  uredjaji: k.uredjaji,
  nacin: nacinOd(k),
  polazna: k.polazna,
  zeljeno: Object.fromEntries(k.nizovi.map((n) => [n.mjesto, { pocetak: n.pocetak, duzina: n.duzina }])),
})

/** Kuhinja sa novom dužinom jednog niza; prostorija raste kad joj zid postane kratak, a prati jedini pun zid. */
function razmjere(k: Kuhinja, n: Niz, duzina: number): Kuhinja {
  const p = { ...k.prostor }
  let pocetak = n.pocetak
  if (n.mjesto === 'ostrvo') {
    const sredina = n.pocetak + n.duzina / 2
    pocetak = Math.round(Math.min(p.sirina - 75 - duzina, Math.max(75, sredina - duzina / 2)))
  } else {
    const osa = n.mjesto === 0 || n.mjesto === 2 ? 'sirina' : 'dubina'
    const L = p[osa]
    const pun = n.pocetak === 0 && n.duzina === L
    const uzKraj = n.pocetak > 0 && n.pocetak + n.duzina === L
    const naspram = k.nizovi.some((x) => x.mjesto === (n.mjesto === 0 ? 2 : 0))
    if (osa === 'sirina' && pun && !naspram) p.sirina = duzina
    else if (osa === 'sirina' && uzKraj) {
      pocetak = L - duzina
      if (pocetak < 0) {
        p.sirina -= pocetak
        pocetak = 0
      }
    } else if (pocetak + duzina > L) {
      if (osa === 'sirina') pocetak = Math.max(0, L - duzina)
      p[osa] = Math.max(L, pocetak + duzina)
    }
  }
  const siri = p.sirina - k.prostor.sirina
  const nizovi = k.nizovi.map((x) => {
    if (x.mjesto === n.mjesto) return { ...x, pocetak, duzina }
    const uzDesni = (x.mjesto === 0 || x.mjesto === 2) && x.pocetak > 0 && x.pocetak + x.duzina === k.prostor.sirina
    if (uzDesni) return { ...x, pocetak: x.pocetak + siri }
    if (x.mjesto === 'ostrvo' && siri)
      return { ...x, pocetak: Math.max(0, Math.min(x.pocetak + Math.round(siri / 2), p.sirina - x.duzina)) }
    return x
  })
  return {
    ...k,
    prostor: p,
    nizovi,
    otvori: k.otvori.flatMap((o) => uZidu(o, p) ?? []),
    voda: uTacki(k.voda, p),
    struja: uTacki(k.struja, p),
  }
}

export type Duzina = { kuhinja: Kuhinja; promjene: Promjena[] } | { razlog: Razlog }

/** Nova dužina niza: prvo isti redoslijed sa drugim širinama, pa element više ili manje, pa iznova. */
export function promijeniDuzinu(k: Kuhinja, m: Mjesto, zeljena: number): Duzina {
  const n = nizNa(k, m)
  const [od, doo] = granice(k, m)
  const duzina = Math.round(Math.min(doo, Math.max(od, zeljena)))
  if (!n || duzina === n.duzina) return { kuhinja: k, promjene: [] }
  const osnova = razmjere(k, n, duzina)
  const novi = nizNa(osnova, m) as Niz
  const prije = ukupno(k)
  const redovi = [{ red: n.donji, c: 0 }]
  for (const [i, e] of n.donji.entries()) {
    if (!samNosi(e.vrsta)) continue
    redovi.push({ red: n.donji.toSpliced(i, 1), c: 45 })
    redovi.push({ red: n.donji.toSpliced(i, 0, { vrsta: e.vrsta, sirina: 60 }), c: 45 })
  }
  const isto = najslicnije(osnova, novi, redovi, prije)
  // ponovno slaganje ne zna za uljarnik, kante i police, pa njih čuva i po cijenu upozorenja
  const posebni = n.donji.some((e) => POSEBNI.has(e.vrsta))
  if (isto && (isto.losih <= prije || posebni)) return { kuhinja: isto.kuhinja, promjene: [] }
  const s = slozi(zahtjevOd(osnova))
  if ('kuhinja' in s) return { kuhinja: s.kuhinja, promjene: s.promjene }
  return isto ? { kuhinja: isto.kuhinja, promjene: [] } : s
}

// ---------- širina jednog elementa ----------
const granica = (vrsta: string, gore: boolean): readonly number[] | null =>
  gore ? DOZVOLJENE_GORE[vrsta as VrstaGornjeg] : DOZVOLJENE[vrsta as VrstaDonjeg]

/** Ostali preuzmu razliku; pozitivna znači da moraju da se suze. „r“ je ono što niko nije mogao da preuzme. */
function nadoknadi<E extends Element>(e: readonly E[], i: number, razlika: number, gore: boolean, desnoPrvo: boolean) {
  const d = e.map((x) => ({ ...x }))
  let r = razlika
  const blizu = d
    .map((_, q) => q)
    .filter((q) => q !== i)
    .sort((a, b) => Math.abs(a - i) - Math.abs(b - i) || (desnoPrvo ? b - a : a - b))
  const po = (f: (v: string) => boolean) => blizu.filter((q) => f((d[q] as E).vrsta))
  const prazni = po(jeProlazan)
  const nose = po((v) => NOSI.has(v))
  const teze = po((v) => !jeProlazan(v) && !NOSI.has(v) && (granica(v, gore)?.length ?? 0) > 10)
  // kad treba mjesta prvo ide popuna; kad ga ima viška, prvo se proširi pravi element
  for (const q of r > 0 ? [...prazni, ...nose, ...teze] : [...nose, ...prazni, ...teze]) {
    if (!r) break
    const x = d[q] as E
    const g = granica(x.vrsta, gore)
    const [min, max] = g
      ? [g[0] as number, g[g.length - 1] as number]
      : [0, x.vrsta === 'praznina' ? Number.POSITIVE_INFINITY : POPUNA_DO]
    // element koji je već van raspona ne smije da se pomjeri još dalje
    const s = Math.min(Math.max(max, x.sirina), Math.max(Math.min(min, x.sirina), x.sirina - r))
    r -= x.sirina - s
    x.sirina = s
  }
  return { d, r }
}
/** Dionica zauzme tačno zadatu dužinu; višak koji niko ne može da preuzme ostaje prazan. */
function uklopi(e: readonly Gornji[], duzina: number): Gornji[] | null {
  const { d, r } = nadoknadi(e, -1, zbir(e) - duzina, true, true)
  if (r > 0) return null
  if (r < 0) d.push({ vrsta: 'praznina', sirina: -r })
  return sastavi(d, -1).d
}
const sastavi = <E extends Element>(d: E[], i: number) => {
  const pomak = d.slice(0, i).filter((x) => jeProlazan(x.vrsta) && !x.sirina).length
  return { d: d.filter((x, q) => q === i || !jeProlazan(x.vrsta) || x.sirina > 0), i: i - pomak }
}

/** Element te vrste i širine na istom mjestu, a zbir ostaje isti. */
function saMjerom(k: Kuhinja, g: Gdje, vrsta: string, sirina: number): Potez | null {
  const n = nizNa(k, g.mjesto)
  const e = elementNa(k, g)
  if (!n || !e) return null
  if (vrsta === e.vrsta && sirina === e.sirina) return { kuhinja: k, gdje: g }
  const razlika = sirina - e.sirina
  if (g.gore) {
    // mjesto daju i uzimaju samo viseći do prve nape, ugla, prozora ili visokog elementa
    const sve = komadi(k, n, n.gornji)
    const x = sve.findIndex((q) => q.iz === g.i && !q.stoji)
    if (x < 0) return null
    const [a, b] = dionica(sve, x)
    const i = x - a
    const { d, r } = nadoknadi(
      sve.slice(a, b).map((q) => q.e),
      i,
      razlika,
      true,
      true,
    )
    if (r > 0) return null
    d[i] = { vrsta: vrsta as VrstaGornjeg, sirina }
    // nema ko da se proširi: ostaje prazno, i to dalje od nape
    const uzNapu = sve[b]?.e.vrsta === 'napa'
    if (r < 0) d.splice(uzNapu ? i : i + 1, 0, { vrsta: 'praznina', sirina: -r })
    const s = sastavi(d, r < 0 && uzNapu ? i + 1 : i)
    return saGornjim(k, n, [...sve.slice(0, a).map((q) => q.e), ...s.d, ...sve.slice(b).map((q) => q.e)], a + s.i)
  }
  const { d, r } = nadoknadi(n.donji, g.i, razlika, false, true)
  if (r > 0 || -r > POPUNA_DO) return null
  d[g.i] = { vrsta: vrsta as VrstaDonjeg, sirina }
  const s = sastavi(d, g.i)
  // nema ko da se proširi: ostatak zatvara popuna uz zid ili uz ugao
  if (r < 0) {
    const [uz = 0] = mjestaPopune(s.d)
    s.d.splice(uz, 0, { vrsta: 'popuna', sirina: -r })
    if (uz <= s.i) s.i++
  }
  return { kuhinja: uskladi(saDonjim(k, n, s.d)), gdje: { ...g, i: s.i } }
}
/** Od kojeg do kojeg komada viseći mogu da se redaju oko komada x. */
const dionica = (sve: readonly Komad[], x: number): [number, number] => {
  const kraj = sve.findIndex((q, i) => i > x && q.stoji)
  return [sve.findLastIndex((q, i) => i < x && q.stoji) + 1, kraj < 0 ? sve.length : kraj]
}
const saGornjim = (k: Kuhinja, n: Niz, gornji: Gornji[], i: number): Potez | null =>
  gornjiStaju(k, n, gornji)
    ? {
        kuhinja: { ...k, nizovi: k.nizovi.map((x) => (x === n ? { ...n, gornji } : x)) },
        gdje: { mjesto: n.mjesto, i, gore: true },
      }
    : null
export function promijeniSirinu(k: Kuhinja, g: Gdje, sirina: number): Potez | null {
  const e = elementNa(k, g)
  if (!e || !Number.isInteger(sirina)) return null
  const smije =
    granica(e.vrsta, !!g.gore)?.includes(sirina) ?? (e.vrsta === 'popuna' && sirina >= 1 && sirina <= POPUNA_DO)
  return smije ? saMjerom(k, g, e.vrsta, sirina) : null
}
/** Širine koje izabrani element ovdje može da ima, od najmanje. */
export function sirine(k: Kuhinja, g: Gdje): number[] {
  const e = elementNa(k, g)
  if (!e) return []
  const sve =
    granica(e.vrsta, !!g.gore) ?? (e.vrsta === 'popuna' ? Array.from({ length: POPUNA_DO }, (_, i) => i + 1) : [])
  return sve.filter((s) => s === e.sirina || !!saMjerom(k, g, e.vrsta, s))
}
/** Susjedi čija se širina promijenila, da sajt može da kaže ko je preuzeo razliku. */
export function promijenjeni(prije: Kuhinja, poslije: Potez): Element[] {
  const g = poslije.gdje
  const red = (k: Kuhinja) => {
    const n = nizNa(k, g.mjesto)
    return ((g.gore ? n?.gornji : n?.donji) ?? []).filter((e) => !jeProlazan(e.vrsta))
  }
  const [a, b] = [red(prije), red(poslije.kuhinja)]
  const moj = elementNa(poslije.kuhinja, g)
  return a.length === b.length ? b.filter((e, i) => e !== moj && e.sirina !== a[i]?.sirina) : []
}

// ---------- element ----------
const pomican = (e: Element | undefined) => !!e && e.vrsta !== 'ugaoni' && e.vrsta !== 'praznina'

/** Mjesta na koja element iz tog niza smije da sjedne. */
export function mozeNa(k: Kuhinja, g: Gdje, na: number) {
  if (g.gore) return !!premjestiGore(k, g, na)
  const d = nizNa(k, g.mjesto)?.donji
  if (!d || na < 0 || na >= d.length || na === g.i || !pomican(d[g.i])) return false
  const [a, b] = na < g.i ? [na, g.i] : [g.i, na]
  return d.slice(a, b + 1).every(pomican)
}
/**
 * Viseći se redaju među sobom, a napa, ugao, prozor i visoki element stoje. Preko njih se mijenja mjesto sa
 * elementom sa druge strane, a širine mjesta ostaju.
 */
function premjestiGore(k: Kuhinja, g: Gdje, na: number): Potez | null {
  const n = nizNa(k, g.mjesto)
  if (!n || na === g.i || !pomican(n.gornji[g.i])) return null
  const sve = komadi(k, n, n.gornji)
  const x = sve.findIndex((q) => q.iz === g.i)
  const slobodan = (q: Komad) => q.iz === na && !q.stoji
  const y = na > g.i ? sve.findIndex(slobodan) : sve.findLastIndex(slobodan)
  if (y < 0) return null
  const red = sve.map((q) => q.e)
  const [a, b] = dionica(sve, x)
  if (y >= a && y < b) {
    red.splice(y, 0, ...red.splice(x, 1))
    return saGornjim(k, n, red, y)
  }
  const [moj, tamo] = [red[x] as Gornji, red[y] as Gornji]
  const staje = (v: string, cm: number) => granica(v, true)?.includes(cm) ?? cm <= POPUNA_DO
  if (tamo.vrsta === 'praznina') {
    // u prazno ide svojom širinom, a uži je samo ako nema mjesta; u uzan ostatak pored prozora ne ide
    const sirina = Math.min(moj.sirina, tamo.sirina)
    if (sirina < Math.min(30, moj.sirina) || !staje(moj.vrsta, sirina)) return null
    red[x] = { vrsta: 'praznina', sirina: moj.sirina }
    const ostatak: Gornji[] = tamo.sirina > sirina ? [{ vrsta: 'praznina', sirina: tamo.sirina - sirina }] : []
    const novi: Gornji = { vrsta: moj.vrsta, sirina }
    red.splice(y, 1, ...(y > x ? [novi, ...ostatak] : [...ostatak, novi]))
    return saGornjim(k, n, red, y > x ? y : y + ostatak.length)
  }
  // zamijene se vrste, a širine mjesta ostaju; dva ista različite širine ne bi ništa promijenila
  if (moj.vrsta === tamo.vrsta && moj.sirina !== tamo.sirina) return null
  if (!staje(moj.vrsta, tamo.sirina) || !staje(tamo.vrsta, moj.sirina)) return null
  red[x] = { vrsta: tamo.vrsta, sirina: moj.sirina }
  red[y] = { vrsta: moj.vrsta, sirina: tamo.sirina }
  return saGornjim(k, n, red, y)
}
/** Prvo mjesto na tu stranu na koje element može; viseći pri tom preskaču napu i prozor. */
export function sljedece(k: Kuhinja, g: Gdje, smjer: -1 | 1): number | null {
  const n = nizNa(k, g.mjesto)
  if (!g.gore || !n) return mozeNa(k, g, g.i + smjer) ? g.i + smjer : null
  for (let na = g.i + smjer; na >= 0 && na < n.gornji.length; na += smjer) if (mozeNa(k, g, na)) return na
  return null
}
export function premjesti(k: Kuhinja, g: Gdje, na: number): Potez | null {
  if (g.gore) return premjestiGore(k, g, na)
  const n = nizNa(k, g.mjesto)
  if (!n || !mozeNa(k, g, na)) return null
  const d = [...n.donji]
  d.splice(na, 0, ...d.splice(g.i, 1))
  return { kuhinja: saDonjim(k, n, d), gdje: { mjesto: g.mjesto, i: na } }
}

const postoji = (k: Kuhinja, ...v: VrstaDonjeg[]) =>
  k.nizovi.some((n) => n.donji.some((e) => (v as string[]).includes(e.vrsta)))

/** Sve što može da stoji u tom nizu; uređaj samo ako ga još nema. */
function ponudaZa(k: Kuhinja, m: Mjesto): VrstaDonjeg[] {
  const r: VrstaDonjeg[] = ['ladice', 'tri-ladice', 'ladica-vrata', 'vrata', 'flase', 'otpad', 'police']
  if (!postoji(k, 'masina')) r.push('masina')
  if (m === 'ostrvo') return r
  r.push('ostava', 'izvlacna', 'metle')
  if (!postoji(k, 'frizider')) r.push('frizider')
  if (!postoji(k, 'rerna', 'ploca-rerna')) r.push('rerna')
  return r
}
const zadata = (v: string): number =>
  (({ flase: 15, otpad: 45, police: 30, izvlacna: 45, popuna: 5 }) as Record<string, number>)[v] ?? 60

/** Ista širina kad može, inače najbliža koju ta vrsta ima i koja ovdje staje. */
function kao(k: Kuhinja, g: Gdje, vrsta: string): Potez | null {
  const e = elementNa(k, g)
  const sve = e && (granica(vrsta, !!g.gore) ?? (vrsta === 'praznina' ? [e.sirina] : []))
  if (!e || !sve) return null
  for (const s of [...sve].sort((a, b) => Math.abs(a - e.sirina) - Math.abs(b - e.sirina) || a - b)) {
    const p = saMjerom(k, g, vrsta, s)
    if (p && uGranicama(p.kuhinja)) return p
  }
  return null
}
const VISECI_VRSTE: VrstaGornjeg[] = ['viseci', 'podizna', 'police-gore']
/** Šta može da stoji umjesto izabranog elementa; kad je druge širine, susjed preuzme razliku. */
export function zamjene(k: Kuhinja, g: Gdje): (VrstaDonjeg | VrstaGornjeg)[] {
  const e = elementNa(k, g)
  if (!e) return []
  let r: (VrstaDonjeg | VrstaGornjeg)[]
  if (g.gore) r = e.vrsta === 'praznina' || VISECI_VRSTE.includes(e.vrsta as 'viseci') ? VISECI_VRSTE : []
  else if (e.vrsta === 'ploca') r = postoji(k, 'rerna') || g.mjesto === 'ostrvo' ? [] : ['ploca-rerna']
  else if (e.vrsta === 'ploca-rerna') r = ['ploca']
  else if (e.vrsta === 'sudopera' || e.vrsta === 'ugaoni' || jeProlazan(e.vrsta)) r = []
  else r = ponudaZa(k, g.mjesto)
  return r.filter((v) => v !== e.vrsta && !!kao(k, g, v))
}
export function zamijeni(k: Kuhinja, g: Gdje, vrsta: VrstaDonjeg | VrstaGornjeg): Potez | null {
  return zamjene(k, g).includes(vrsta) ? kao(k, g, vrsta) : null
}

/** Šta se uopšte može dodati u taj niz. */
export const dodaci = (k: Kuhinja, m: Mjesto): VrstaDonjeg[] => [...ponudaZa(k, m), 'popuna']
/** Nov element desno od izabranog; ostali se suze. Kad ni najuži ne staje, null. */
export function dodaj(k: Kuhinja, g: Gdje, vrsta: VrstaDonjeg): Potez | null {
  const n = nizNa(k, g.mjesto)
  if (!n || g.gore || !dodaci(k, g.mjesto).includes(vrsta)) return null
  const e = n.donji[g.i]
  const nov: Donji = { vrsta, sirina: zadata(vrsta) }
  const zadnji = n.donji.length - 1
  const uz = g.i === zadnji && e?.vrsta === 'ugaoni' && zadnji > 0 ? g.i : g.i + 1
  if (vrsta === 'popuna') {
    const sa = n.donji.toSpliced(uz, 0, nov)
    const m = nadoknadi(sa, uz, nov.sirina, false, false)
    if (m.r) return null
    const { d, i } = sastavi(m.d, uz)
    return { kuhinja: saDonjim(k, n, d), gdje: { mjesto: g.mjesto, i } }
  }
  const redovi: { red: Donji[]; c: number; i: number }[] = []
  if (e?.vrsta === 'praznina') {
    for (const s of STANDARDNE[vrsta] ?? [])
      if (s <= e.sirina) {
        const ostatak: Donji[] = e.sirina > s ? [{ vrsta: 'praznina', sirina: e.sirina - s }] : []
        redovi.push({ red: n.donji.toSpliced(g.i, 1, { vrsta, sirina: s }, ...ostatak), c: e.sirina - s, i: g.i })
      }
  } else redovi.push({ red: n.donji.toSpliced(uz, 0, nov), c: 0, i: uz })
  const r = najslicnije(k, n, redovi, ukupno(k))
  if (!r) return null
  const d = nizNa(r.kuhinja, g.mjesto)?.donji ?? []
  const cilj = redovi[0]?.i ?? g.i
  // popuna je možda dodata ispred, pa se traži najbliži element te vrste
  const i = d.reduce((b, x, j) => (x.vrsta === vrsta && (b < 0 || Math.abs(j - cilj) < Math.abs(b - cilj)) ? j : b), -1)
  return { kuhinja: uskladi(r.kuhinja), gdje: { mjesto: g.mjesto, i } }
}

/** Popuna nestaje samo kad susjed može da je preuzme. */
const bezPopune = (n: Niz, i: number) => {
  const { d: m, r } = nadoknadi(n.donji, i, -(n.donji[i] as Donji).sirina, false, true)
  // ako razliku preuzme druga popuna, ništa nije dobijeno
  const popuna = (d: readonly Donji[]) => d.reduce((s, e, q) => s + (q !== i && e.vrsta === 'popuna' ? e.sirina : 0), 0)
  return !r && popuna(m) === popuna(n.donji) ? m.toSpliced(i, 1) : null
}
export const mozeUkloniti = (k: Kuhinja, g: Gdje) => {
  const e = elementNa(k, g)
  if (g.gore) return !!e && VISECI_VRSTE.includes(e.vrsta as 'viseci')
  const n = nizNa(k, g.mjesto)
  if (n && e?.vrsta === 'popuna') return !!bezPopune(n, g.i)
  return !!e && !['sudopera', 'ploca', 'ploca-rerna', 'ugaoni', 'praznina'].includes(e.vrsta)
}
/** Ostali se prošire; kad ne mogu, na zidu ostaje prazno mjesto iste širine. */
export function ukloni(k: Kuhinja, g: Gdje): (Potez & { prazno: number }) | null {
  const n = nizNa(k, g.mjesto)
  const e = n && elementNa(k, g)
  if (!n || !e || !mozeUkloniti(k, g)) return null
  if (g.gore) {
    const p = saMjerom(k, g, 'praznina', e.sirina)
    return p && { ...p, prazno: e.sirina }
  }
  const gdje = { mjesto: g.mjesto, i: Math.min(g.i, n.donji.length - 2) }
  if (e.vrsta === 'popuna') return { kuhinja: saDonjim(k, n, bezPopune(n, g.i) as Donji[]), gdje, prazno: 0 }
  const r = najslicnije(k, n, [{ red: n.donji.toSpliced(g.i, 1), c: 0 }], ukupno(k))
  if (r) return { kuhinja: uskladi(r.kuhinja), gdje, prazno: 0 }
  const d = n.donji.toSpliced(g.i, 1, { vrsta: 'praznina', sirina: e.sirina })
  return { kuhinja: uskladi(saDonjim(k, n, d)), gdje: g, prazno: e.sirina }
}

// ---------- ostrvo i oblik ----------
/** Isti zid, sa ostrvom ili bez njega. */
export function saOstrvom(k: Kuhinja, da: boolean): Duzina {
  if (k.oblik !== 'zid' && k.oblik !== 'ostrvo') return { kuhinja: k, promjene: [] }
  const z = zahtjevOd(k)
  const glavni = z.zeljeno?.[0]
  const zahtjev: Zahtjev = { ...z, oblik: da ? 'ostrvo' : 'zid', zeljeno: glavni ? { 0: glavni } : {} }
  const bez = k.nizovi.filter((n) => n.mjesto !== 'ostrvo')
  // bez ostrva glavni zid ostaje kakav jeste, osim kad je na ostrvu bila ploča
  if (!da && bez.some((n) => n.donji.some((e) => e.vrsta === 'ploca' || e.vrsta === 'ploca-rerna')))
    return { kuhinja: { ...k, oblik: 'zid', nizovi: bez }, promjene: [] }
  const s = slozi(zahtjev)
  if (!('kuhinja' in s) || !da) return s
  const novo = nizNa(s.kuhinja, 'ostrvo')
  // glavni zid koji je kupac već uredio ostaje isti ako sa novim ostrvom nema greške
  const isti = novo && { ...k, oblik: 'ostrvo' as const, nizovi: [...bez, novo] }
  const jednaPloca = isti && isti.nizovi.flatMap((n) => n.donji).filter((e) => e.vrsta.startsWith('ploca')).length === 1
  return isti && jednaPloca && ukupno(isti) <= ukupno(k) ? { kuhinja: isti, promjene: [] } : s
}
