// Izgled jednog niza spreda, sa širinama elemenata; po želji i sa kotama visine.
import { LIN, okviri, PLOCA_V, vrhKuhinje } from '../3d/prostor.ts'
import type { Kuhinja, Mjesto } from '../kuhinja/model.ts'
import { linija, natpis, oznaka } from './svg.ts'

export type OpcijeZida = {
  w: number
  h: number
  /** Dužina i visine sa brojevima. */
  kote?: boolean
  /** Bez brojeva, za sličice. */
  bezMjera?: boolean
  izabran?: number | null
  greske?: number[]
  /** Elementi se biraju: tada svaki ima svoje ime za čitač. */
  bira?: (i: number) => string
  /** U redu slijeva ili na sredini. */
  lijevo?: boolean
  metar?: (cm: number) => string
}
export type CrtezZida = { svg: string; X: number; Y: number; m: number; redom: { i: number; a: number; b: number }[] }

const D0 = 0.09
const D1 = 0.86

export function crtajZid(k: Kuhinja, mjesto: Mjesto, o: OpcijeZida): CrtezZida {
  const okv = okviri(k).find((x) => x.niz.mjesto === mjesto)
  if (!okv?.donji.length) return { svg: '', X: 0, Y: 0, m: 1, redom: [] }
  const od = okv.donji[0]?.a ?? 0
  const L = okv.niz.duzina / 100
  const vrh = okv.ostrvo ? PLOCA_V : vrhKuhinje(k.prostor.visina)
  const mjere = !o.bezMjera
  const [gore, dolje] = [o.kote ? 44 : mjere ? 26 : 2, mjere ? 24 : 2]
  const m = Math.max(1, Math.min((o.w - 4 - (o.kote ? 74 : 0)) / L, (o.h - gore - dolje) / vrh))
  const X = 2 + (o.w - 4 - (o.kote ? 74 : 0) - L * m) * (o.lijevo ? 0 : 0.5)
  const Y = o.h - dolje
  let s = ''
  const px = (a: number) => X + (a - od) * m
  const kv = (a: number, b: number, y0: number, y1: number, klasa = 'el', jos = {}, sadrzaj = '') => {
    s += oznaka(
      'rect',
      {
        x: px(a) + 0.5,
        y: Y - y1 * m,
        width: Math.max(1, (b - a) * m - 1),
        height: Math.max(1, (y1 - y0) * m),
        class: klasa,
        ...jos,
      },
      sadrzaj,
    )
  }
  const krila = (a: number, b: number, y0: number, y1: number) => {
    const n = b - a > 0.65 ? 2 : 1
    for (let i = 0; i < n; i++) kv(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, y0, y1)
  }
  // prozor iza visećih i ploče
  for (const p of k.otvori.filter((x) => x.zid === mjesto && x.vrsta === 'prozor')) {
    const a = (p.od - okv.niz.pocetak) / 100
    const b = a + p.sirina / 100
    const [c, d] = mjesto === 0 || mjesto === 1 ? [a, b] : [L - b, L - a]
    const [x, y] = [Math.max(0, c), Math.min(L, d)]
    if (y > x)
      kv(od + x, od + y, Math.max(PLOCA_V, p.parapet / 100), Math.min(vrh, (p.parapet + p.visina) / 100), 'okno')
  }
  const visok = (v: string) => v === 'frizider' || v === 'rerna' || v === 'ostava'
  let plocaOd: number | null = null
  const zatvoriPlocu = (b: number) => {
    if (plocaOd !== null) kv(plocaOd, b, 0.885, PLOCA_V, 'ploca')
    plocaOd = null
  }
  for (const e of okv.donji) {
    const { a, b, vrsta: v } = e
    if (v === 'praznina' || visok(v)) zatvoriPlocu(a)
    else plocaOd ??= a
    if (v === 'popuna') kv(a, b, D0, D1, 'el popuna')
    else if (v === 'frizider' || v === 'ostava') {
      kv(a, b, D0, D1)
      kv(a, b, D1, vrh)
    } else if (v === 'rerna') {
      kv(a, b, D0, D1)
      kv(a, b, 0.865, 1.455, 'el rerna')
      kv(a, b, 1.46, vrh)
    } else if (v === 'ladice' || v === 'ploca') {
      kv(a, b, D0, 0.47)
      kv(a, b, 0.495, D1)
    } else if (v === 'ploca-rerna') {
      const c = (a + b) / 2
      if (b - a > 0.66) kv(a, b, D0, D1)
      kv(c - 0.3, c + 0.3, D0, 0.262)
      kv(c - 0.3, c + 0.3, 0.27, D1, 'el rerna')
    } else if (v === 'masina') {
      kv(a, b, D0, D1)
      kv(a, b, 0.76, D1)
    } else if (v === 'ugaoni') {
      const uLijevo = e === okv.donji[0]
      kv(uLijevo ? a : b - 0.6, uLijevo ? a + 0.6 : b, D0, D1, 'el popuna')
      kv(uLijevo ? a + 0.6 : a, uLijevo ? b : b - 0.6, D0, D1)
    } else if (v !== 'praznina') krila(a, b, D0, D1)
    if (v === 'ploca' || v === 'ploca-rerna') kv(a + 0.03, b - 0.03, PLOCA_V, PLOCA_V + 0.018, 'ploca')
    if (v === 'sudopera') {
      const x = px((a + b) / 2)
      const y = Y - PLOCA_V * m
      s += oznaka('path', { d: `M${x},${y}v${-0.26 * m}q0,${-0.07 * m} ${0.08 * m},${-0.07 * m}`, class: 'cijev' })
    }
  }
  zatvoriPlocu(okv.donji[okv.donji.length - 1]?.b ?? od + L)
  for (const e of okv.gornji) {
    if (e.vrsta === 'praznina') continue
    if (e.vrsta === 'popuna') kv(e.a, e.b, LIN, vrh, 'el popuna')
    else if (e.vrsta === 'napa') {
      kv(e.a, e.b, LIN, LIN + 0.07, 'el rerna')
      krila(e.a, e.b, LIN + 0.07, vrh)
    } else krila(e.a, e.b, LIN, vrh)
  }
  // preko svega: izabran, greška i mjesto za dodir
  for (const e of okv.donji) {
    const greska = o.greske?.includes(e.i)
    if (greska) kv(e.a, e.b, 0, vrh, 'pogresan')
    if (e.i === o.izabran) kv(e.a, e.b, 0, vrh, 'izabran')
    if (mjere && e.sirina * 0.01 * m >= 15)
      s += natpis(px((e.a + e.b) / 2), Y + 17, e.sirina, greska ? 'sir losa' : 'sir')
    if (o.bira)
      kv(e.a, e.b, 0, vrh, 'dodir', {
        'data-el': e.i,
        role: 'button',
        tabindex: e.i === (o.izabran ?? okv.donji[0]?.i) ? 0 : -1,
        'aria-pressed': String(e.i === o.izabran),
        'aria-label': o.bira(e.i),
      })
  }
  if (mjere) {
    // na ostrvu iznad ploče stoji ploča za kuvanje
    const y = Y - vrh * m - 10 - (okv.ostrvo ? 0.03 * m : 0)
    s += oznaka('path', {
      d: `M${px(od)},${y}H${px(od + L)}M${px(od)},${y - 5}v10M${px(od + L)},${y - 5}v10`,
      class: 'kota',
    })
    if (o.kote) {
      s += natpis(px(od + L / 2), y - 9, o.metar?.(okv.niz.duzina) ?? okv.niz.duzina, 'mjt')
      const x = px(od + L) + 14
      for (const [a, b] of okv.ostrvo
        ? [[0, PLOCA_V]]
        : [
            [0, PLOCA_V],
            [PLOCA_V, LIN],
            [LIN, vrh],
          ]) {
        const [p, q] = [Y - (a as number) * m, Y - (b as number) * m]
        s += linija(x, p, x, q, 'kota') + linija(x - 5, p, x + 5, p, 'kota') + linija(x - 5, q, x + 5, q, 'kota')
        s += natpis(x + 10, (p + q) / 2 + 5, Math.round(((b as number) - (a as number)) * 100), 'mjt', {
          'text-anchor': 'start',
        })
      }
    }
  }
  return { svg: s, X, Y, m, redom: okv.donji.map((e) => ({ i: e.i, a: e.a - od, b: e.b - od })) }
}
