// Prazan zid sa prozorima, vratima i mjestima za vodu i struju (četvrti korak).
import { duzinaZida, type Otvor, type Prostor, type Zid } from '../kuhinja/model.ts'
import { linija, natpis, oznaka } from './svg.ts'

type Opcije = { w: number; h: number; voda: number | null; struja: number | null; metar: (cm: number) => string }
export type PrazanZid = {
  svg: string
  X: number
  Y: number
  m: number /** Mjesto na zidu za x na crtežu. */
  od(x: number): number
}

export function crtajPrazanZid(p: Prostor, otvori: Otvor[], zid: Zid, o: Opcije): PrazanZid {
  const L = duzinaZida(p, zid)
  const m = Math.min((o.w - 20) / L, (o.h - 80) / p.visina)
  const X = (o.w - L * m) / 2
  const Y = (o.h + p.visina * m) / 2 + 6
  // naspramni i lijevi zid gledaju se spreda, pa mjera ide zdesna
  const obrnut = zid === 2 || zid === 3
  const x = (od: number) => X + (obrnut ? L - od : od) * m
  let s = oznaka('rect', { x: X, y: Y - p.visina * m, width: L * m, height: p.visina * m, class: 'zid puni' })
  for (const t of otvori.filter((q) => q.zid === zid))
    s += oznaka('rect', {
      x: Math.min(x(t.od), x(t.od + t.sirina)),
      y: Y - (t.parapet + t.visina) * m,
      width: t.sirina * m,
      height: t.visina * m,
      class: t.vrsta === 'prozor' ? 'okno' : 'okno vrata',
    })
  s += linija(X, Y - 92 * m, X + L * m, Y - 92 * m, 'radna')
  const y = Y - p.visina * m - 14
  s += oznaka('path', { d: `M${X},${y}H${X + L * m}M${X},${y - 5}v10M${X + L * m},${y - 5}v10`, class: 'kota' })
  s += natpis(X + (L * m) / 2, y - 8, o.metar(L), 'mjt')
  for (const [od, v, klasa] of [
    [o.voda, 55, 'znak-voda'],
    [o.struja, 30, 'znak-struja'],
  ] as const) {
    if (od === null) continue
    s += linija(x(od), Y, x(od), Y - v * m, 'nit')
    s += oznaka('circle', { cx: x(od), cy: Y - v * m, r: 9, class: klasa })
    // brojevi su na dva kraja niti, da se ne preklope kad su mjesta blizu
    s += natpis(x(od), klasa === 'znak-voda' ? Y - v * m - 16 : Y + 22, `${od} cm`, 'mjt')
  }
  return {
    svg: s,
    X,
    Y,
    m,
    od: (px) => {
      const u = Math.min(L, Math.max(0, (px - X) / m))
      return Math.round((obrnut ? L - u : u) / 5) * 5
    },
  }
}
