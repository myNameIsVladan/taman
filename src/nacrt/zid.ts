// Izgled jednog niza spreda: isti frontovi kao u 3D-u. Kratke mjere ovdje, a pune kote su u detalj.ts.
import { DUB, DUB_G, frontoviNiza, LIN, type Okvir, okviri, PLOCA_V, vrhKuhinje } from '../3d/prostor.ts'
import { DOLJE, type Front, GORE } from '../kuhinja/fronte.ts'
import { jeVisok, type Kuhinja, type Mjesto, type Otvor, preklapa } from '../kuhinja/model.ts'
import { smetaVisecim } from '../kuhinja/raspored/niz.ts'
import { linija, natpis, oznaka } from './svg.ts'

export type OpcijeZida = {
  w: number
  h: number
  /** Dužina i visine sa brojevima. */
  kote?: boolean
  /** Bez brojeva, za sličice. */
  bezMjera?: boolean
  izabran?: number | null
  izabranGore?: number | null
  greske?: number[]
  /** Elementi se biraju: tada svaki ima svoje ime za čitač. */
  bira?: (i: number) => string
  biraGore?: (i: number) => string
  /** U redu slijeva ili na sredini. */
  lijevo?: boolean
  metar?: (cm: number) => string
}
export type CrtezZida = { svg: string; X: number; Y: number; m: number; redom: { i: number; a: number; b: number }[] }

/** Metri niza u jedinice crteža. */
export type Mjerilo = { x: (u: number) => number; y: (v: number) => number; m: number }
export const kutija = (T: Mjerilo, a: number, b: number, y0: number, y1: number, klasa = 'el', jos = {}, sta = '') =>
  oznaka(
    'rect',
    {
      x: T.x(a) + 0.5,
      y: T.y(y1),
      width: Math.max(1, (b - a) * T.m - 1),
      height: Math.max(1, (y1 - y0) * T.m),
      class: klasa,
      ...jos,
    },
    sta,
  )

/** Otvor u zidu iza niza, u mjerama niza; prazno kad niz ne prolazi ispred njega. */
export function otvorNiza(o: Okvir, q: Otvor): [number, number] | null {
  if (q.zid !== o.niz.mjesto) return null
  const poc = Math.abs(o.x[0]) > 0.5 ? o.o[0] : o.o[2]
  const s = Math.abs(o.x[0]) > 0.5 ? o.x[0] : o.x[2]
  const [a, b] = [(q.od / 100 - poc) * s, ((q.od + q.sirina) / 100 - poc) * s]
  return [Math.min(a, b), Math.max(a, b)]
}

const klasaFronta = (f: Front) => (f.tip === 'fiksno' ? 'el popuna' : f.tip === 'rerna' ? 'el rerna' : 'el')
/** Prozor, frontovi, ploča i slavina. */
export function lica(k: Kuhinja, okv: Okvir, T: Mjerilo, saUglom = false): string {
  const od = saUglom ? 0 : (okv.donji[0]?.a ?? 0)
  const L = saUglom ? okv.duzina : okv.niz.duzina / 100
  const vrh = okv.ostrvo ? PLOCA_V : vrhKuhinje(k.prostor.visina)
  let s = ''
  const kv = (a: number, b: number, y0: number, y1: number, klasa?: string) => {
    s += kutija(T, a, b, y0, y1, klasa)
  }
  for (const p of k.otvori) {
    const q = p.vrsta === 'prozor' ? otvorNiza(okv, p) : null
    if (!q) continue
    const [a, b] = [Math.max(od, q[0]), Math.min(od + L, q[1])]
    if (b > a) kv(a, b, Math.max(PLOCA_V, p.parapet / 100), Math.min(vrh, (p.parapet + p.visina) / 100), 'okno')
  }
  const F = frontoviNiza(k, okv)
  if (saUglom && okv.ugao) {
    // ugaoni element pripada glavnom zidu, a ovdje se vidi njegovo drugo krilo
    const strana = (dub: number, y0: number, y1: number) => {
      const [a, b] = okv.ugao === 'lijevo' ? [dub, 0.9] : [okv.duzina - 0.9, okv.duzina - dub]
      kv(okv.ugao === 'lijevo' ? 0 : b, okv.ugao === 'lijevo' ? a : okv.duzina, y0, y1, 'el popuna')
      kv(a, b, y0, y1)
    }
    strana(DUB, DOLJE / 1000, GORE / 1000)
    if (okv.ugaoGore) strana(DUB_G, LIN, vrh)
  }
  let plocaOd: number | null = saUglom && okv.ugao === 'lijevo' ? 0 : null
  const zatvoriPlocu = (b: number) => {
    if (plocaOd !== null) kv(plocaOd, b, 0.885, PLOCA_V, 'ploca')
    plocaOd = null
  }
  const police = (a: number, b: number, y0: number, y1: number, nivoi: number[]) => {
    kv(a, b, y0, y1, 'el otvoreno')
    for (const y of nivoi) s += linija(T.x(a) + 0.5, T.y(y), T.x(b) - 0.5, T.y(y), 'polica')
  }
  for (const [i, e] of okv.donji.entries()) {
    const { a, b, vrsta: v } = e
    if (v === 'praznina' || jeVisok(v)) zatvoriPlocu(a)
    else plocaOd ??= a
    if (v === 'ugaoni') {
      const uLijevo = i === 0
      kv(uLijevo ? a : b - 0.6, uLijevo ? a + 0.6 : b, 0.09, 0.86, 'el popuna')
    }
    if (v === 'police') police(a, b, 0.09, 0.885, b - a < 0.25 ? [0.37, 0.64] : [0.49])
    for (const f of F.donji[i] ?? []) kv(a + f.x0 / 1000, a + f.x1 / 1000, f.y0 / 1000, f.y1 / 1000, klasaFronta(f))
    if (v === 'masina') kv(a, b, 0.76, 0.862)
    if (v === 'ploca' || v === 'ploca-rerna') kv(a + 0.03, b - 0.03, PLOCA_V, PLOCA_V + 0.018, 'ploca')
    if (v === 'sudopera')
      s += oznaka('path', {
        d: `M${T.x((a + b) / 2)},${T.y(PLOCA_V)}v${-0.26 * T.m}q0,${-0.07 * T.m} ${0.08 * T.m},${-0.07 * T.m}`,
        class: 'cijev',
      })
  }
  zatvoriPlocu(saUglom ? L : (okv.donji[okv.donji.length - 1]?.b ?? od + L))
  for (const [i, e] of okv.gornji.entries()) {
    if (e.vrsta === 'napa') kv(e.a, e.b, LIN, LIN + 0.05, 'el rerna')
    if (e.vrsta === 'police-gore')
      police(
        e.a,
        e.b,
        LIN,
        vrh,
        [1.79, 2.11].filter((y) => y < vrh - 0.14),
      )
    for (const f of F.gornji[i] ?? [])
      kv(e.a + f.x0 / 1000, e.a + f.x1 / 1000, f.y0 / 1000, f.y1 / 1000, klasaFronta(f))
  }
  return s
}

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
  const px = (a: number) => X + (a - od) * m
  const T: Mjerilo = { x: px, y: (v) => Y - v * m, m }
  let s = lica(k, okv, T)
  // preko svega: izabran, greška i mjesto za dodir
  const biraj = (ime: 'data-el' | 'data-gore', i: number, izabran: boolean, prvi: boolean, opis: string) => ({
    [ime]: i,
    role: 'button',
    tabindex: prvi ? 0 : -1,
    'aria-pressed': String(izabran),
    'aria-label': opis,
  })
  for (const e of okv.donji) {
    const visina = jeVisok(e.vrsta) ? vrh : PLOCA_V + 0.02
    const greska = o.greske?.includes(e.i)
    if (greska) s += kutija(T, e.a, e.b, 0, visina, 'pogresan')
    if (e.i === o.izabran) s += kutija(T, e.a, e.b, 0, visina, 'izabran')
    if (mjere && e.sirina * 0.01 * m >= 15)
      s += natpis(px((e.a + e.b) / 2), Y + 17, e.sirina, greska ? 'sir losa' : 'sir')
    if (o.bira) {
      const jeste = e.i === o.izabran
      const prvi = e.i === (o.izabran ?? okv.donji[0]?.i)
      s += kutija(T, e.a, e.b, 0, visina, 'dodir', biraj('data-el', e.i, jeste, prvi, o.bira(e.i)))
    }
  }
  for (const e of okv.gornji) {
    if (e.i === o.izabranGore) s += kutija(T, e.a, e.b, LIN, vrh, 'izabran')
    // prazno mjesto se bira samo ako na njega može da se vrati element
    const zauzeto =
      okv.donji.some((d) => jeVisok(d.vrsta) && preklapa(d.a, d.b, e.a + 1e-3, e.b - 1e-3)) ||
      k.otvori.some((q) => {
        const p = smetaVisecim(q) ? otvorNiza(okv, q) : null
        return !!p && preklapa(p[0], p[1], e.a + 1e-3, e.b - 1e-3)
      })
    if (o.biraGore && e.vrsta !== 'popuna' && !(e.vrsta === 'praznina' && zauzeto)) {
      const jeste = e.i === o.izabranGore
      s += kutija(T, e.a, e.b, LIN, vrh, 'dodir', biraj('data-gore', e.i, jeste, true, o.biraGore(e.i)))
    }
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
