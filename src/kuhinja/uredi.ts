// Izmjene koje kupac radi rukom: dužina zida, pomjeranje, dodavanje, zamjena i uklanjanje elementa.
// Zbir širina ostaje tačno dužina niza (FR-012), a viseći uvijek prate donje.

import { uGranicama } from './link.ts'
import {
  DOZVOLJENE,
  type Donji,
  duzinaZida,
  GRANICE,
  type Kuhinja,
  type Mjesto,
  type Niz,
  type Otvor,
  POPUNA_DO,
  type Prostor,
  type Uredjaj,
  type VrstaDonjeg,
} from './model.ts'
import { type Gdje, provjeri } from './pravila.ts'
import { gornjiZa, type Nacin } from './raspored/niz.ts'
import { type Promjena, type Razlog, slozi, type Zahtjev } from './raspored/oblici.ts'

export type Potez = { kuhinja: Kuhinja; gdje: Gdje }

export const nizNa = (k: Kuhinja, m: Mjesto) => k.nizovi.find((n) => n.mjesto === m)
export const elementNa = (k: Kuhinja, g: Gdje) => nizNa(k, g.mjesto)?.donji[g.i]
const samNosi = (v: VrstaDonjeg) => v === 'ladice' || v === 'vrata'
const ukupno = (k: Kuhinja) => provjeri(k).length

const saDonjim = (k: Kuhinja, n: Niz, donji: Donji[]): Kuhinja => {
  const novi: Niz = { ...n, donji }
  novi.gornji = gornjiZa(k, novi)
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
    const moguce = DOZVOLJENE[x.vrsta] ?? [x.sirina]
    const teze = samNosi(x.vrsta) ? 1 : 2.5
    const dalje = new Map<number, Cvor>()
    for (const [zbir, cv] of sada)
      for (const s of moguce) {
        const z = zbir + s
        if (z > duzina) continue
        const c = cv.c + Math.abs(s - x.sirina) * teze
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
  if (isto && isto.losih <= prije) return { kuhinja: isto.kuhinja, promjene: [] }
  const s = slozi(zahtjevOd(osnova))
  if ('kuhinja' in s) return { kuhinja: s.kuhinja, promjene: s.promjene }
  return isto ? { kuhinja: isto.kuhinja, promjene: [] } : s
}

// ---------- element ----------
const pomican = (e: Donji | undefined) => !!e && e.vrsta !== 'ugaoni' && e.vrsta !== 'praznina'

/** Mjesta na koja element iz tog niza smije da sjedne. */
export function mozeNa(k: Kuhinja, g: Gdje, na: number) {
  const d = nizNa(k, g.mjesto)?.donji
  if (!d || na < 0 || na >= d.length || na === g.i || !pomican(d[g.i])) return false
  const [a, b] = na < g.i ? [na, g.i] : [g.i, na]
  return d.slice(a, b + 1).every(pomican)
}
export function premjesti(k: Kuhinja, g: Gdje, na: number): Potez | null {
  const n = nizNa(k, g.mjesto)
  if (!n || !mozeNa(k, g, na)) return null
  const d = [...n.donji]
  d.splice(na, 0, ...d.splice(g.i, 1))
  return { kuhinja: saDonjim(k, n, d), gdje: { mjesto: g.mjesto, i: na } }
}

const postoji = (k: Kuhinja, ...v: VrstaDonjeg[]) =>
  k.nizovi.some((n) => n.donji.some((e) => (v as string[]).includes(e.vrsta)))

/** Šta može da stoji umjesto izabranog elementa, iste širine. */
export function zamjene(k: Kuhinja, g: Gdje): VrstaDonjeg[] {
  const e = elementNa(k, g)
  if (!e) return []
  if (e.vrsta === 'ploca') return postoji(k, 'rerna') || g.mjesto === 'ostrvo' ? [] : ['ploca-rerna']
  if (e.vrsta === 'ploca-rerna') return ['ploca']
  if (e.vrsta === 'sudopera' || e.vrsta === 'ugaoni' || e.vrsta === 'popuna' || e.vrsta === 'praznina') return []
  const naZidu = g.mjesto !== 'ostrvo'
  const r: VrstaDonjeg[] = ['ladice', 'vrata']
  if (naZidu) r.push('ostava')
  if (!postoji(k, 'masina')) r.push('masina')
  if (naZidu && !postoji(k, 'frizider')) r.push('frizider')
  if (naZidu && !postoji(k, 'rerna', 'ploca-rerna')) r.push('rerna')
  return r.filter((v) => v !== e.vrsta && DOZVOLJENE[v]?.includes(e.sirina))
}
export function zamijeni(k: Kuhinja, g: Gdje, vrsta: VrstaDonjeg): Potez | null {
  const n = nizNa(k, g.mjesto)
  if (!n || !zamjene(k, g).includes(vrsta)) return null
  const d = n.donji.map((e, i) => (i === g.i ? { ...e, vrsta } : e))
  return { kuhinja: uskladi(saDonjim(k, n, d)), gdje: g }
}

/** Šta se uopšte može dodati u taj niz; uređaj samo ako ga još nema. */
export function dodaci(k: Kuhinja, m: Mjesto): VrstaDonjeg[] {
  const r: VrstaDonjeg[] = ['ladice', 'vrata']
  if (m !== 'ostrvo') r.push('ostava')
  if (!postoji(k, 'masina')) r.push('masina')
  if (m !== 'ostrvo' && !postoji(k, 'frizider')) r.push('frizider')
  if (m !== 'ostrvo' && !postoji(k, 'rerna', 'ploca-rerna')) r.push('rerna')
  return r
}
/** Nov element desno od izabranog; ostali se suze. Kad ni najuži ne staje, null. */
export function dodaj(k: Kuhinja, g: Gdje, vrsta: VrstaDonjeg): Potez | null {
  const n = nizNa(k, g.mjesto)
  if (!n || !dodaci(k, g.mjesto).includes(vrsta)) return null
  const e = n.donji[g.i]
  const nov: Donji = { vrsta, sirina: 60 }
  const redovi: { red: Donji[]; c: number; i: number }[] = []
  if (e?.vrsta === 'praznina') {
    for (const s of DOZVOLJENE[vrsta] ?? [])
      if (s <= e.sirina) {
        const ostatak: Donji[] = e.sirina > s ? [{ vrsta: 'praznina', sirina: e.sirina - s }] : []
        redovi.push({ red: n.donji.toSpliced(g.i, 1, { vrsta, sirina: s }, ...ostatak), c: e.sirina - s, i: g.i })
      }
  } else {
    const zadnji = n.donji.length - 1
    const uz = g.i === zadnji && e?.vrsta === 'ugaoni' && zadnji > 0 ? g.i : g.i + 1
    redovi.push({ red: n.donji.toSpliced(uz, 0, nov), c: 0, i: uz })
  }
  const r = najslicnije(k, n, redovi, ukupno(k))
  if (!r) return null
  const d = nizNa(r.kuhinja, g.mjesto)?.donji ?? []
  const cilj = redovi[0]?.i ?? g.i
  // popuna je možda dodata ispred, pa se traži najbliži element te vrste
  const i = d.reduce((b, x, j) => (x.vrsta === vrsta && (b < 0 || Math.abs(j - cilj) < Math.abs(b - cilj)) ? j : b), -1)
  return { kuhinja: uskladi(r.kuhinja), gdje: { mjesto: g.mjesto, i } }
}

export const mozeUkloniti = (k: Kuhinja, g: Gdje) => {
  const e = elementNa(k, g)
  return !!e && !['sudopera', 'ploca', 'ploca-rerna', 'ugaoni', 'popuna', 'praznina'].includes(e.vrsta)
}
/** Ostali se prošire; kad ne mogu, na zidu ostaje prazno mjesto iste širine. */
export function ukloni(k: Kuhinja, g: Gdje): (Potez & { prazno: number }) | null {
  const n = nizNa(k, g.mjesto)
  const e = n?.donji[g.i]
  if (!n || !e || !mozeUkloniti(k, g)) return null
  const bez = n.donji.toSpliced(g.i, 1)
  const r = najslicnije(k, n, [{ red: bez, c: 0 }], ukupno(k))
  const gdje = { mjesto: g.mjesto, i: Math.min(g.i, bez.length - 1) }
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
