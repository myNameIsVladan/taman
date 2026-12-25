// Pogled odozgo: zidovi, vrata, prozori, elementi, voda i struja, i mjesto sa kog se gleda.
import {
  DUBINA,
  DUBINA_OSTRVA,
  type Kuhinja,
  type Oblik,
  type Otvor,
  type Prostor,
  polozaji,
  type Tacka,
  type Zid,
} from '../kuhinja/model.ts'
import { type Okvir, okvir } from '../kuhinja/pravila.ts'
import { natpis, oznaka } from './svg.ts'

export type OpcijeTlocrta = {
  w: number
  h: number
  /** Mjere sobe uz lijevi i gornji zid. */
  metar?: (cm: number) => string
  oko?: { x: number; z: number; cx: number; cz: number } | null
  voda?: Tacka
  struja?: Tacka
  /** Niz koji se trenutno uređuje. */
  aktivan?: Kuhinja['nizovi'][number]['mjesto'] | null
}
export type CrtezTlocrta = { svg: string; X: number; Y: number; m: number }

/** Tačka na zidu, i pravac od zida ka sobi. */
export const naZidu = (p: Prostor, z: Zid, od: number): { x: number; z: number; nx: number; nz: number } => {
  if (z === 0) return { x: od, z: 0, nx: 0, nz: 1 }
  if (z === 2) return { x: od, z: p.dubina, nx: 0, nz: -1 }
  return z === 1 ? { x: p.sirina, z: od, nx: -1, nz: 0 } : { x: 0, z: od, nx: 1, nz: 0 }
}

/** Grub raspored po obliku, dok kuhinja još nije složena. */
export function poObliku(o: Oblik, p: Prostor): Okvir[] {
  const { sirina: W, dubina: D } = p
  const s = Math.min(DUBINA, D / 3)
  const krak = Math.min(240, Math.max(150, D - 90))
  const r: Okvir[] = [{ x0: 0, x1: W, z0: 0, z1: s }]
  if (o === 'L' || o === 'U') r.push({ x0: W - s, x1: W, z0: s, z1: krak })
  if (o === 'U') r.push({ x0: 0, x1: s, z0: s, z1: krak })
  if (o === 'paralelna') r.push({ x0: 0, x1: W, z0: D - s, z1: D })
  if (o === 'ostrvo') r.push({ x0: W * 0.2, x1: W * 0.8, z0: 175, z1: 175 + DUBINA_OSTRVA })
  return r
}

export function crtajTlocrt(p: Prostor, otvori: Otvor[], elementi: Kuhinja | Okvir[], o: OpcijeTlocrta): CrtezTlocrta {
  const rub = o.metar ? 46 : 6
  const m = Math.max(0.01, Math.min((o.w - 2 * rub) / p.sirina, (o.h - 2 * rub) / p.dubina))
  const X = (o.w - p.sirina * m) / 2
  const Y = (o.h - p.dubina * m) / 2
  let s = ''
  const kv = (q: Okvir, klasa: string, jos = {}) => {
    s += oznaka('rect', {
      x: X + q.x0 * m,
      y: Y + q.z0 * m,
      width: (q.x1 - q.x0) * m,
      height: (q.z1 - q.z0) * m,
      class: klasa,
      ...jos,
    })
  }
  if (Array.isArray(elementi)) for (const q of elementi) kv(q, 'el')
  else
    for (const n of elementi.nizovi) {
      const ostrvo = n.mjesto === 'ostrvo'
      const klasa = `${ostrvo ? 'el ostrvo' : 'el'}${n.mjesto === o.aktivan ? ' aktivan' : ''}`
      if (ostrvo) kv(okvir(elementi, n, n.pocetak, n.pocetak + n.duzina, DUBINA - DUBINA_OSTRVA, DUBINA), klasa)
      else
        for (const e of polozaji(n, n.donji)) {
          if (e.vrsta === 'praznina') continue
          kv(okvir(elementi, n, e.od, e.do, 0, DUBINA), e.vrsta === 'popuna' ? `${klasa} popuna` : klasa)
        }
    }
  kv({ x0: 0, x1: p.sirina, z0: 0, z1: p.dubina }, 'zid')
  const T = (x: number, z: number) => `${(X + x * m).toFixed(1)},${(Y + z * m).toFixed(1)}`
  for (const t of otvori) {
    const [a, b] = [naZidu(p, t.zid, t.od), naZidu(p, t.zid, t.od + t.sirina)]
    s += oznaka('path', { d: `M${T(a.x, a.z)}L${T(b.x, b.z)}`, class: t.vrsta === 'vrata' ? 'rupa' : 'prozor' })
    if (t.vrsta === 'vrata') {
      const kraj = [a.x + a.nx * t.sirina, a.z + a.nz * t.sirina] as const
      // luk ide od otvorenog krila do dovratnika; smjer zavisi od zida
      const smjer = t.zid === 0 || t.zid === 3 ? (t.zid === 0 ? 0 : 1) : t.zid === 2 ? 1 : 0
      const r = t.sirina * m
      s += oznaka('path', {
        d: `M${T(a.x, a.z)}L${T(...kraj)}A${r.toFixed(1)},${r.toFixed(1)} 0 0 ${smjer} ${T(b.x, b.z)}`,
        class: 'krilo',
      })
    }
  }
  for (const [vrsta, t] of [
    ['voda', o.voda],
    ['struja', o.struja],
  ] as const) {
    if (!t) continue
    const q = naZidu(p, t.zid, t.od)
    s += oznaka('circle', {
      cx: X + (q.x + q.nx * 14) * m,
      cy: Y + (q.z + q.nz * 14) * m,
      r: 6,
      class: `znak-${vrsta}`,
    })
  }
  if (o.metar) {
    const [x, y] = [X - 18, Y - 18]
    const [W, D] = [p.sirina * m, p.dubina * m]
    s += oznaka('path', {
      d: `M${X},${y}H${X + W}M${X},${y - 5}v10M${X + W},${y - 5}v10M${x},${Y}V${Y + D}M${x - 5},${Y}h10M${x - 5},${Y + D}h10`,
      class: 'kota',
    })
    s += natpis(X + W / 2, y - 8, o.metar(p.sirina), 'mjt')
    s += natpis(x - 8, Y + D / 2, o.metar(p.dubina), 'mjt', { transform: `rotate(-90 ${x - 8} ${Y + D / 2})` })
  }
  if (o.oko) {
    // kamera stoji i izvan sobe; na crtežu ostaje na samom rubu
    const cx = Math.min(p.sirina + 30, Math.max(-30, o.oko.x * 100))
    const cz = Math.min(p.dubina + 30, Math.max(-30, o.oko.z * 100))
    const [ex, ez] = [X + cx * m, Y + cz * m]
    const u = Math.atan2(o.oko.cz - o.oko.z, o.oko.cx - o.oko.x)
    const r = Math.min(110 * m, 26)
    const k = (v: number) => `${(ex + Math.cos(v) * r).toFixed(1)},${(ez + Math.sin(v) * r).toFixed(1)}`
    s += oznaka('path', {
      d: `M${ex.toFixed(1)},${ez.toFixed(1)}L${k(u - 0.42)}A${r},${r} 0 0 1 ${k(u + 0.42)}Z`,
      class: 'pogled',
    })
    s += oznaka('circle', { cx: ex, cy: ez, r: 3.5, class: 'oko' })
  }
  return { svg: s, X, Y, m }
}
