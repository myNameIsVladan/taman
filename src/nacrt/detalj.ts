// Zid sa svim mjerama: lanci kota, oznake elemenata, otvaranje, a za radionicu i korpusi bez frontova.
import { frontoviNiza, LIN, type Okvir, PLOCA_V, vrhKuhinje } from '../3d/prostor.ts'
import { izrada as I } from '../firma/izrada.ts'
import { type Front, ZAZOR } from '../kuhinja/fronte.ts'
import { jeVisok, type Kuhinja } from '../kuhinja/model.ts'
import type { Izrada, Pozicija, Prikljucak } from './izrada.ts'
import { linija, natpis, oznaka } from './svg.ts'
import { kutija, lica, type Mjerilo } from './zid.ts'

export type OpcijeDetalja = {
  w: number
  h: number
  /** Milimetri za radionicu, inače centimetri. */
  mm: boolean
  /** Korpusi bez frontova. */
  otvoren?: boolean
}
const lijevo = { 'text-anchor': 'start' }

/** Lanac kota: crtica na svakoj granici i mjera između; preuske mjere idu naizmjenično iznad i ispod. */
export function lanac(
  tacke: number[],
  T: (v: number) => number,
  y: number,
  ispis: (v: number) => string | number,
  uspravno = false,
) {
  const t = [...new Set(tacke.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b)
  if (t.length < 2) return ''
  const [p, q] = [T(t[0] as number), T(t.at(-1) as number)]
  let s = uspravno ? linija(y, p, y, q, 'kota') : linija(p, y, q, y, 'kota')
  for (const v of t) {
    const c = T(v)
    s += uspravno ? linija(y - 5, c + 5, y + 5, c - 5, 'kota') : linija(c - 5, y + 5, c + 5, y - 5, 'kota')
  }
  let zadnjaUska = false
  for (let i = 1; i < t.length; i++) {
    const [a, b] = [t[i - 1] as number, t[i] as number]
    const tekst = String(ispis(b - a))
    const sredina = (T(a) + T(b)) / 2
    const mjesta = Math.abs(T(b) - T(a))
    const uska = mjesta < tekst.length * 7.4 + 3
    const spusti: boolean = uska && !zadnjaUska
    zadnjaUska = spusti
    if (uspravno) {
      const x = y - 6
      // uspravna mjera stoji uz liniju; kad ne stane, piše vodoravno pored nje
      s += uska
        ? natpis(y + 9, sredina + 4.5, tekst, 'kot', lijevo)
        : natpis(x, sredina, tekst, 'kot', { transform: `rotate(-90 ${x} ${sredina})` })
    } else s += natpis(sredina, spusti ? y + 17 : y - 6, tekst, 'kot')
  }
  return s
}

/** Isprekidane linije se sastaju na strani šarki; strelica znači da se izvlači. */
export function otvaranje(T: Mjerilo, x0: number, x1: number, f: Front): string {
  const [a, b, d, g] = [T.x(x0), T.x(x1), T.y(f.y0 / 1000), T.y(f.y1 / 1000)]
  const put = (s: string) => oznaka('path', { d: s, class: 'otvara' })
  if (f.tip === 'lijevo') return put(`M${b},${g}L${a},${(g + d) / 2}L${b},${d}`)
  if (f.tip === 'desno') return put(`M${a},${g}L${b},${(g + d) / 2}L${a},${d}`)
  if (f.tip === 'gore') return put(`M${a},${d}L${(a + b) / 2},${g}L${b},${d}`)
  if (f.tip === 'poklopac') return put(`M${a},${g}L${(a + b) / 2},${d}L${b},${g}`)
  if (f.tip === 'izvlacno' || f.tip === 'ladica') {
    const [x, y] = [(a + b) / 2, d - Math.min(24, (d - g) * 0.3)]
    return oznaka('path', { d: `M${x},${y - 9}v14M${x - 4},${y}l4,5l4,-5`, class: 'izvlaci' })
  }
  return ''
}

const podloga = (x: number, y: number, width: number, height: number) =>
  oznaka('rect', { x, y, width, height, class: 'podloga' })
const znacka = (x: number, y: number, s: string) => {
  const w = s.length * 9.5 + 8
  return oznaka('rect', { x: x - w / 2, y: y - 14, width: w, height: 19, class: 'znacka' }) + natpis(x, y, s, 'zn')
}

/** Ploče od kojih je element sastavljen: bokovi, police, sanduci ladica i mjesto za uređaj. */
export function ploceElementa(p: Pozicija, T: Mjerilo, x0: number, mjere = true): string {
  if (!p.dijelovi.length) return ''
  const t = I.iverica / 1000
  const [a, b, d, g] = [x0, x0 + p.sirina / 1000, p.y0 / 1000, (p.y0 + p.visina) / 1000]
  let s = kutija(T, a, b, d, g, 'korpus')
  const crta = (x1: number, y1: number, x2: number, y2: number, k = 'ivica') => {
    s += linija(T.x(x1), T.y(y1), T.x(x2), T.y(y2), k)
  }
  const ploca = (y: number, k = 'ivica') => {
    crta(a + t, y, b - t, y, k)
    crta(a + t, y + t, b - t, y + t, k)
  }
  crta(a + t, d, a + t, g)
  crta(b - t, d, b - t, g)
  crta(a + t, d + t, b - t, d + t)
  crta(a + t, g - t, b - t, g - t)
  for (const y of p.crtez.stalne) ploca(y / 1000)
  for (const y of p.crtez.police) {
    ploca(y / 1000, 'pokretna')
    if (mjere && p.sirina * T.m > 40_000) s += natpis(T.x(a + t) + 5, T.y(y / 1000 + t) - 4, y, 'sitno', lijevo)
  }
  for (const l of p.crtez.ladice)
    s += kutija(T, a + l.x0 / 1000 + 0.012, a + l.x1 / 1000 - 0.012, l.y / 1000, (l.y + l.h) / 1000, 'sanduk')
  if (p.crtez.nisa) {
    const [n0, n1] = p.crtez.nisa
    crta(a + t, n0 / 1000, b - t, Math.min(n1 / 1000, g), 'nisa')
    crta(a + t, Math.min(n1 / 1000, g), b - t, n0 / 1000, 'nisa')
  }
  if (p.crtez.mehanizam) s += kutija(T, a + 0.04, b - 0.04, d + 0.05, g - 0.08, 'sanduk')
  return s
}

export const znakPrikljucka = (x: number, y: number, sta: Prikljucak['sta']) =>
  sta === 'voda' || sta === 'odvod' || sta === 'odvodNape'
    ? oznaka('circle', { cx: x, cy: y, r: 5.5, class: sta === 'voda' ? 'znak-voda' : 'znak-odvod' })
    : oznaka('rect', { x: x - 5, y: y - 5, width: 10, height: 10, class: 'znak-struja' })

export function crtajDetalj(k: Kuhinja, okv: Okvir, x: Izrada, o: OpcijeDetalja): string {
  const L = okv.duzina
  const vrh = okv.ostrvo ? PLOCA_V : vrhKuhinje(k.prostor.visina)
  const plafon = okv.ostrvo ? PLOCA_V : k.prostor.visina / 100
  const [ml, md, mg, mdolje] = [84, o.mm ? 84 : 58, 74, 74]
  const m = Math.min((o.w - ml - md) / L, (o.h - mg - mdolje) / plafon)
  const X = ml + (o.w - ml - md - L * m) / 2
  const Y = o.h - mdolje - Math.max(0, (o.h - mg - mdolje - plafon * m) / 2)
  const T: Mjerilo = { x: (u) => X + u * m, y: (v) => Y - v * m, m }
  const mjesto = okv.niz.mjesto
  const moje = x.pozicije.filter((p) => p.mjesto === mjesto)
  const ispis = (v: number) => (o.mm ? Math.round(v * 1000) : Math.round(v * 100))
  let s = ''
  // pod i plafon
  s += linija(T.x(0) - 12, Y, T.x(L) + 12, Y, 'glavna')
  if (!okv.ostrvo) s += linija(T.x(0), T.y(plafon), T.x(L), T.y(plafon), 'tanka')
  if (o.otvoren) {
    s += ploceIspod(k, okv, T)
    for (const p of moje)
      s += p.dijelovi.length
        ? ploceElementa(p, T, p.x0 / 1000)
        : kutija(T, p.x0 / 1000, p.x1 / 1000, p.y0 / 1000, (p.y0 + p.visina) / 1000, 'el popuna')
    for (const q of x.prikljucci) if (q.mjesto === mjesto) s += znakPrikljucka(T.x(q.x / 1000), T.y(q.y / 1000), q.sta)
  } else {
    s += lica(k, okv, T, true)
    const F = frontoviNiza(k, okv)
    for (const [niz, f] of [
      [okv.donji, F.donji],
      [okv.gornji, F.gornji],
    ] as const)
      for (const [i, e] of niz.entries())
        for (const q of f[i] ?? []) {
          const [a, b] = [e.a + q.x0 / 1000, e.a + q.x1 / 1000]
          s += otvaranje(T, a, b, q)
          if (!o.mm || q.tip === 'rerna' || q.tip === 'fiksno') continue
          const mjera = `${Math.floor(q.x1 - q.x0 - ZAZOR)} × ${Math.round(q.y1 - q.y0 - ZAZOR)}`
          const [cx, cy] = [(T.x(a) + T.x(b)) / 2, (T.y(q.y0 / 1000) + T.y(q.y1 / 1000)) / 2]
          const lezi = (b - a) * m > mjera.length * 6.4 + 6
          const mjera2 = mjera.length * 6.4 + 4
          const cy2 = cy + (lezi ? -6 : 4)
          if (lezi || (q.y1 - q.y0) * 0.001 * m > mjera.length * 6.4 + 34)
            s +=
              (lezi ? podloga(cx - mjera2 / 2, cy2 - 12, mjera2, 16) : podloga(cx - 8, cy - mjera2 / 2, 16, mjera2)) +
              natpis(cx, cy2, mjera, 'sitno', lezi ? {} : { transform: `rotate(-90 ${cx} ${cy})` })
        }
  }
  // oznake: donji na sokli, viseći pri vrhu, visoki u visini očiju
  for (const p of moje) {
    const y = p.gore ? vrh - 0.03 - 16 / m : jeVisok(p.vrsta) ? 1.12 : 0.045 - 5 / m
    s += znacka(T.x((p.x0 + p.x1) / 2000), T.y(y), p.oznaka)
  }
  // lanci: gore viseći i ukupno, dolje donji i ukupno
  const ivice = (e: { a: number; b: number }[]) => [0, ...e.flatMap((q) => [q.a, q.b]), L]
  if (okv.gornji.some((e) => e.vrsta !== 'praznina')) s += lanac(ivice(okv.gornji), T.x, T.y(plafon) - 22, ispis)
  s += lanac([0, L], T.x, T.y(plafon) - 54, ispis)
  s += lanac(ivice(okv.donji), T.x, Y + 26, ispis)
  s += lanac([0, L], T.x, Y + 62, ispis)
  // visine
  const visine = okv.ostrvo ? [0, PLOCA_V] : [0, PLOCA_V, LIN, vrh, plafon]
  s += lanac(visine, T.y, X - 26, ispis, true)
  if (o.mm) {
    s += lanac([0, plafon], T.y, X - 58, ispis, true)
    s += lanac([0, 0.09, 0.9, PLOCA_V, ...(okv.ostrvo ? [] : [LIN, vrh])], T.y, T.x(L) + 32, ispis, true)
  } else s += lanac([0, plafon], T.y, X - 58, ispis, true)
  return s
}
/** Radna ploča, na crtežu bez frontova. */
function ploceIspod(k: Kuhinja, okv: Okvir, T: Mjerilo) {
  let s = ''
  let od: number | null = okv.ugao === 'lijevo' ? 0 : null
  const kraj = (b: number) => {
    if (od !== null) s += kutija(T, od, b, 0.9, PLOCA_V, 'ploca')
    od = null
  }
  for (const e of okv.donji) {
    if (e.vrsta === 'praznina' || jeVisok(e.vrsta)) kraj(e.a)
    else od ??= e.a
  }
  kraj(okv.duzina)
  return k ? s : ''
}

/** Presjek kroz zid: dubine i visine, isto za donji sa visećim, visoki i ostrvo. */
export function crtajPresjek(k: Kuhinja, sta: 'donji' | 'visoki' | 'ostrvo', w: number, h: number): string {
  const vrh = vrhKuhinje(k.prostor.visina)
  const plafon = k.prostor.visina / 100
  const H = sta === 'ostrvo' ? 0.98 : plafon
  const [u0, u1] = sta === 'ostrvo' ? [-0.36, 0.64] : [0, 0.66]
  const m = Math.min((w - 130) / (u1 - u0), (h - 100) / plafon)
  const X = 74 - u0 * m
  const Y = h - 62
  const T: Mjerilo = { x: (u) => X + u * m, y: (v) => Y - v * m, m }
  const kv = (a: number, b: number, y0: number, y1: number, klasa = 'korpus') =>
    oznaka('rect', { x: T.x(a), y: T.y(y1), width: (b - a) * m, height: (y1 - y0) * m, class: klasa })
  const D = I.donji.dubina / 1000
  const iza = I.izaDonjih / 1000
  const uv = 0.6 - I.sokla.uvucena / 1000
  const u = (v: number) => Math.round(v * 1000)
  let s = linija(T.x(u0) - 10, Y, T.x(u1) + 6, Y, 'glavna')
  if (sta !== 'ostrvo')
    s += linija(T.x(0), T.y(plafon), T.x(0), Y, 'glavna') + linija(T.x(0), T.y(plafon), T.x(u1), T.y(plafon), 'tanka')
  const front = (x: number, y0: number, y1: number) => kv(x - I.front / 1000, x, y0, y1, 'front')
  s += kv(uv - 0.018, uv, 0, 0.09, 'front')
  if (sta === 'visoki') {
    s += kv(iza, iza + D, 0.09, vrh) + front(0.6, 0.095, 0.862) + front(0.6, 0.865, vrh)
    if (plafon - vrh > 0.03) s += kv(iza, 0.585, vrh + 0.011, plafon, 'front')
    s += lanac([0, 0.09, vrh, plafon], T.y, T.x(u1) + 18, u, true)
  } else {
    s += kv(iza, iza + D, 0.09, 0.9)
    s += front(0.6, 0.095, 0.462) + front(0.6, 0.498, 0.859)
    s += kv(iza + 0.04, iza + 0.54, 0.13, 0.33, 'sanduk') + kv(iza + 0.04, iza + 0.54, 0.53, 0.73, 'sanduk')
    if (sta === 'ostrvo') s += kv(-0.35, 0.622, 0.9, 0.92, 'ploca') + kv(-0.06, -0.04, 0.09, 0.9, 'front')
    else {
      s += kv(0, 0.622, 0.9, 0.92, 'ploca') + kv(0, 0.012, 0.92, LIN, 'front')
      s += kv(0, I.viseci.dubina / 1000, LIN, vrh) + front(0.375, LIN, vrh)
      for (const y of [1.78, 2.1]) if (y < vrh - 0.15) s += kv(0.003, 0.335, y, y + 0.018, 'ivica-p')
      if (plafon - vrh > 0.03) s += kv(0, 0.36, vrh + 0.011, plafon, 'front')
      s += lanac([0, 0.375], T.x, T.y(vrh) + 22, u)
    }
    s += lanac([0, 0.09, 0.9, PLOCA_V, ...(sta === 'ostrvo' ? [] : [LIN, vrh, plafon])], T.y, T.x(u1) + 18, u, true)
  }
  // dubine: zid, prostor iza, korpus, front
  s += lanac(sta === 'ostrvo' ? [-0.06, 0.02, 0.58, 0.6] : [0, iza, iza + D, 0.6], T.x, Y + 22, u)
  s += lanac(sta === 'ostrvo' ? [-0.35, 0.622] : sta === 'visoki' ? [0, 0.6] : [0, 0.622], T.x, Y + 50, u)
  return H ? s : ''
}
