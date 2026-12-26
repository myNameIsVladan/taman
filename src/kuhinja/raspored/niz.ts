// Slaganje jednog niza: gdje idu sudopera, mašina, ploča i visoki elementi, a ostatak se popuni dozvoljenim širinama.
import {
  type Donji,
  type Gornji,
  jePloca,
  jeVisok,
  type Kuhinja,
  type Niz,
  type Otvor,
  POPUNA_DO,
  polozaji,
  preklapa,
  SIRINE,
  UGAO,
  VISECI,
  type VrstaDonjeg,
  type Zid,
} from '../model.ts'

export type Nacin = 'povoljno' | 'ladice'
/** ugao: niz drži ugaoni element na tom kraju; uzUgao: ugao pripada susjednom nizu. */
export type Kraj = 'zid' | 'otvoren' | 'ugao' | 'uzUgao'
export type ZahtjevNiza = {
  duzina: number
  lijevo: Kraj
  desno: Kraj
  sudopera: boolean
  masina: boolean
  ploca: 'ploca' | 'ploca-rerna' | null
  visoki: VrstaDonjeg[]
  napa: boolean
  nacin: Nacin
  /** Mjere od početka niza. */
  voda: number | null
  struja: number | null
  /** Gdje ne smije visoki element, i gdje je prozor. */
  bezVisokih: [number, number][]
  prozori: [number, number][]
}
export type Kandidat = { cijena: number; donji: Donji[] }

// ---------- popunjavanje praznog mjesta ----------
const TEZINA: Record<number, number> = { 90: 3, 80: 3, 60: 3.1, 50: 4.4, 45: 4.6, 40: 4.7, 30: 6.5 }
const NAJDUZE = 800
const tacno = new Float64Array(NAJDUZE + 1).fill(Number.POSITIVE_INFINITY)
const zadnja = new Int16Array(NAJDUZE + 1)
tacno[0] = 0
for (let g = 30; g <= NAJDUZE; g++)
  for (const s of SIRINE) {
    const c = (tacno[g - s] ?? Number.POSITIVE_INFINITY) + (TEZINA[s] as number)
    if (c < (tacno[g] as number)) {
      tacno[g] = c
      zadnja[g] = s
    }
  }
/** Dužine koje se mogu složiti bez popune. */
const PUNE = [...tacno.keys()].filter((g) => Number.isFinite(tacno[g]))

type Popuna = { cijena: number; sirine: number[]; popuna: number }
const razlozi = (g: number) => {
  const r: number[] = []
  while (g > 0) {
    r.push(zadnja[g] as number)
    g -= zadnja[g] as number
  }
  return r.sort((a, b) => a - b)
}
/** Najbolja popuna dužine g; uz ugao prvi element ima jedna vrata, da se ne sudari sa susjednim nizom. */
const napravi = (g: number, uzUgao: boolean): Popuna => {
  let naj: Popuna & { g: number; prva: number } = {
    cijena: Number.POSITIVE_INFINITY,
    sirine: [],
    popuna: 0,
    g: 0,
    prva: 0,
  }
  for (const prva of uzUgao && g >= 30 ? SIRINE.filter((s) => s <= 60 && s <= g) : [0])
    for (let p = 0; p <= Math.min(POPUNA_DO, g - prva); p++) {
      const c = (tacno[g - prva - p] as number) + (prva ? (TEZINA[prva] as number) : 0) + (p ? 2 + p * 0.6 : 0)
      if (c < naj.cijena) naj = { cijena: c, sirine: [], popuna: p, g: g - prva - p, prva }
    }
  return { cijena: naj.cijena, popuna: naj.popuna, sirine: [...(naj.prva ? [naj.prva] : []), ...razlozi(naj.g)] }
}
const tabela = [false, true].map((u) => Array.from({ length: 601 }, (_, g) => napravi(g, u))) as [Popuna[], Popuna[]]
const popuni = (g: number, uzUgao = false) => tabela[uzUgao ? 1 : 0][g] as Popuna

/** Uže od ovoga nema svoj viseći element. */
const USKO = 20
const uglovni = (k: Kraj) => k === 'ugao' || k === 'uzUgao'
const SUDOPERE = [80, 60, 90]

/** Najboljih `koliko` rasporeda, od najboljeg; prazno kad traženo ne staje. */
export function kandidati(z: ZahtjevNiza, koliko = 12): Kandidat[] {
  const naj: { c: number; f: () => Donji[] }[] = []
  const dodaj = (c: number, f: () => Donji[]) => {
    if (naj.length >= koliko && c >= (naj[naj.length - 1]?.c as number)) return
    let i = naj.length
    while (i > 0 && (naj[i - 1]?.c as number) > c) i--
    naj.splice(i, 0, { c, f })
    if (naj.length > koliko) naj.pop()
  }
  const vis = z.visoki.length * 60
  const strane = vis ? (['desno', 'lijevo'] as const).filter((s) => !uglovni(z[s])) : ([null] as const)
  for (const strana of strane) {
    const visOd = strana === 'lijevo' ? 0 : z.duzina - vis
    if (vis && z.bezVisokih.some(([a, b]) => preklapa(visOd, visOd + vis, a, b))) continue
    const uL = z.lijevo === 'ugao' ? UGAO : strana === 'lijevo' ? vis : 0
    const uD = z.desno === 'ugao' ? UGAO : strana === 'desno' ? vis : 0
    const M = z.duzina - uL - uD
    if (M < 0) continue
    const gL = strana === 'lijevo' ? 'visoki' : z.lijevo
    const gD = strana === 'desno' ? 'visoki' : z.desno
    const osnova = vis && z[strana ?? 'desno'] === 'otvoren' ? 4 : 0
    const slozi = (sredina: Donji[]): Donji[] => [
      ...(z.lijevo === 'ugao' ? [{ vrsta: 'ugaoni' as const, sirina: UGAO }] : []),
      ...(strana === 'lijevo' ? z.visoki.map((vrsta) => ({ vrsta, sirina: 60 })) : []),
      ...sredina,
      ...(strana === 'desno' ? [...z.visoki].reverse().map((vrsta) => ({ vrsta, sirina: 60 })) : []),
      ...(z.desno === 'ugao' ? [{ vrsta: 'ugaoni' as const, sirina: UGAO }] : []),
    ]
    const ugL = gL !== 'visoki' && uglovni(gL)
    const ugD = gD !== 'visoki' && uglovni(gD)
    const tip = (s: number, uzPlocu: boolean, uzUgao: boolean): Donji => ({
      vrsta: !uzUgao && s >= 40 && (z.nacin === 'ladice' || uzPlocu) ? 'ladice' : 'vrata',
      sirina: s,
    })
    // krajnji dio: od ivice (zid, visoki, ugao) prema sredini
    const kraj = (g: number, ug: boolean, uzPlocu: boolean): Donji[] => {
      const p = popuni(g, ug)
      return [
        ...(p.popuna ? [{ vrsta: 'popuna' as const, sirina: p.popuna }] : []),
        ...p.sirine.map((s, i) => tip(s, uzPlocu && i === p.sirine.length - 1, ug && i === 0)),
      ]
    }
    const trosak = (g: number, k: Kraj | 'visoki', ug: boolean) => {
      const p = popuni(g, ug)
      return p.cijena + (p.popuna && k === 'otvoren' ? 6 : 0)
    }

    if (!z.sudopera && !z.ploca) {
      // samo ostave: element uz svaki ugao ima jedna vrata
      for (const s of ugL && ugD && M > 60 ? SIRINE.filter((x) => x <= 60 && x <= M) : [0]) {
        const ug = ugL || ugD
        dodaj(osnova + trosak(M - s, ug ? 'uzUgao' : gL, ug) + (s ? (TEZINA[s] as number) : 0), () => {
          const niz = kraj(M - s, ug, false)
          if (ugD && !ugL) niz.reverse()
          return slozi(s ? [...niz, tip(s, false, true)] : niz)
        })
      }
      continue
    }

    const masine = z.masina ? [60, 45] : [0]
    const ploce = z.ploca ? (z.napa ? [60, 90] : [60, 80, 90]) : [0]
    for (const sud of z.sudopera ? SUDOPERE : [0])
      for (const mas of z.sudopera ? masine : [0])
        for (const pl of ploce) {
          const S = sud + mas
          const R = M - S - pl
          if (R < 0) continue
          const cM =
            osnova +
            (mas === 45 ? 14 : 0) +
            (sud === 60 && M > 260 ? 3 : 0) +
            (sud === 90 ? 1 : 0) +
            (pl === 60 && z.nacin === 'ladice' && M > 330 ? 2 : 0) +
            (pl === 90 && sud && M < 300 ? 6 : 0)
          for (const masPrije of mas ? [true, false] : [false])
            for (const sudPrvi of sud && pl ? [true, false] : [!!sud]) {
              const izmedju = !sud || !pl ? 0 : masPrije === sudPrvi ? 40 : 0 // mašina između broji se kao radni prostor
              for (const g1 of sud && pl ? PUNE : [0]) {
                if (g1 > R || g1 > 210) break
                if (g1 < izmedju) continue
                const T = R - g1
                const radni = g1 + (izmedju ? 0 : mas)
                const cG = cM + (g1 ? (tacno[g1] as number) : 0) + (sud && pl ? Math.abs(radni - 80) * 0.08 : 0)
                for (const a of PUNE) {
                  if (a > T) break
                  for (const g0 of a === T - a ? [a] : [a, T - a]) {
                    const g2 = T - g0
                    const plPrva = !sudPrvi && !!pl
                    const plZadnja = !!pl && (sudPrvi || !sud)
                    if (plPrva && (gL === 'zid' || gL === 'visoki') && g0 < 15) continue
                    if (plZadnja && (gD === 'zid' || gD === 'visoki') && g2 < 15) continue
                    let c = cG + trosak(g0, gL, ugL) + trosak(g2, gD, ugD)
                    const plOd = uL + (sudPrvi && sud ? g0 + S + g1 : g0)
                    const sOd = uL + (sudPrvi ? g0 : g0 + pl + g1) + (masPrije ? mas : 0)
                    // slobodan niz (ostrvo) ljepši je kad je ploča na sredini
                    if (!sud && gL === 'otvoren' && gD === 'otvoren') c += Math.abs(g0 - g2) * 0.15
                    if (sud) {
                      const s = sOd + sud / 2
                      if (z.voda !== null) c += Math.max(0, Math.abs(s - z.voda) - 20) * 0.12
                      if (z.prozori.some(([p, q]) => s > p && s < q)) c -= 3
                      if ((ugL && sudPrvi && g0 < 30) || (ugD && !plZadnja && g2 < 30)) c += 8
                    }
                    if (pl) {
                      if (z.struja !== null) c += Math.max(0, Math.abs(plOd + pl / 2 - z.struja) - 40) * 0.03
                      if (z.prozori.some(([p, q]) => preklapa(plOd, plOd + pl, p, q))) c += 30
                      if (plPrva && g0 < 30) c += 12
                      if (plZadnja && g2 < 30) c += 12
                    }
                    dodaj(c, () => {
                      const Sm: Donji[] = [{ vrsta: 'sudopera', sirina: sud }]
                      if (mas) Sm[masPrije ? 'unshift' : 'push']({ vrsta: 'masina', sirina: mas })
                      const Pm: Donji[] = pl ? [{ vrsta: z.ploca as 'ploca', sirina: pl }] : []
                      const sred = razlozi(g1)
                      const doPloce = sudPrvi ? sred.length - 1 : 0
                      const m1 = sred.map((s, i) => tip(s, i === doPloce, false))
                      return slozi([
                        ...kraj(g0, ugL, plPrva),
                        ...(sudPrvi && sud ? [...Sm, ...m1, ...Pm] : sud ? [...Pm, ...m1, ...Sm] : Pm),
                        ...kraj(g2, ugD, plZadnja).reverse(),
                      ])
                    })
                  }
                }
              }
            }
        }
  }
  return naj.map(({ c, f }) => ({ cijena: c, donji: f() }))
}

// ---------- viseći prate donje ----------
export const smetaVisecim = (o: Otvor) => o.parapet + o.visina > VISECI.od && o.parapet < VISECI.do

/** Otvori koji smetaju visećima, duž zida na kome je niz; i oni sa susjednog zida, na mjestu ugla. */
const prozoriNiza = (k: Pick<Kuhinja, 'otvori'>, zid: Zid): [number, number][] =>
  k.otvori.filter((o) => o.zid === zid && smetaVisecim(o)).map((o) => [o.od, o.od + o.sirina])

export function gornjiZa(
  k: Pick<Kuhinja, 'otvori' | 'prostor' | 'uredjaji'>,
  niz: Pick<Niz, 'mjesto' | 'pocetak' | 'donji'>,
): Gornji[] {
  if (niz.mjesto === 'ostrvo') return []
  const zid = niz.mjesto
  const prozori = prozoriNiza(k, zid)
  const napa = k.uredjaji.vrste.includes('napa')
  const r: Gornji[] = []
  const stavi = (vrsta: Gornji['vrsta'], sirina: number) => {
    const z = r[r.length - 1]
    if (sirina <= 0) return
    if (vrsta === 'praznina' && z?.vrsta === 'praznina') z.sirina += sirina
    else r.push({ vrsta, sirina })
  }
  /** Najveći element koji staje u s, uz lijevu ili desnu ivicu; ostatak je praznina. */
  const dio = (s: number, uzLijevu: boolean) => {
    const e = [...SIRINE].reverse().find((x) => x <= s) ?? 0
    if (uzLijevu) stavi('viseci', e)
    stavi('praznina', s - e)
    if (!uzLijevu) stavi('viseci', e)
  }
  for (const e of polozaji(niz, niz.donji)) {
    const p = prozori.filter(([a, b]) => preklapa(e.od, e.do, a, b))
    if (jeVisok(e.vrsta) || e.vrsta === 'praznina') stavi('praznina', e.sirina)
    else if (e.vrsta === 'ugaoni') {
      const naPocetku = e.i === 0
      const susjed: Zid = (zid === 0 ? (naPocetku ? 3 : 1) : 0) as Zid
      const susjedni = prozoriNiza(k, susjed).some(([a]) => a < UGAO)
      stavi(p.length || susjedni ? 'praznina' : 'ugaoni', e.sirina)
    } else if (p.length) {
      const a = Math.max(e.od, Math.min(...p.map((x) => x[0])))
      const b = Math.min(e.do, Math.max(...p.map((x) => x[1])))
      if (e.vrsta === 'popuna') stavi('praznina', e.sirina)
      else {
        dio(a - e.od, true)
        stavi('praznina', b - a)
        dio(e.do - b, false)
      }
    } else if (e.vrsta === 'popuna') stavi('popuna', e.sirina)
    else if (jePloca(e.vrsta) && napa) {
      const n = e.sirina >= 90 ? 90 : 60
      const uz = Math.floor((e.sirina - n) / 2)
      stavi('popuna', uz)
      stavi('napa', n)
      stavi('popuna', e.sirina - n - uz)
    } else stavi('viseci', e.sirina)
  }
  return bezUskih(r)
}
/** Iznad uljarnika nema posebnog uskog elementa: prvi susjed je za toliko širi, a kad ga nema, tu je otvorena polica. */
function bezUskih(g: Gornji[]): Gornji[] {
  const r = g.map((e) => ({ ...e }))
  for (let i = 0; i < r.length; i++) {
    const e = r[i] as Gornji
    if (e.vrsta !== 'viseci' || e.sirina >= USKO) continue
    const s = [i - 1, i + 1]
      .filter((j) => r[j]?.vrsta === 'viseci' && (r[j] as Gornji).sirina + e.sirina <= 100)
      .sort((a, b) => (r[a] as Gornji).sirina - (r[b] as Gornji).sirina)[0]
    if (s === undefined) e.vrsta = 'police-gore'
    else {
      ;(r[s] as Gornji).sirina += e.sirina
      r.splice(i--, 1)
    }
  }
  return r
}

/** Dijelovi zida na kojima viseći ne može da visi: prozori i visoki elementi. */
const zauzetoGore = (k: Pick<Kuhinja, 'otvori'>, niz: Pick<Niz, 'mjesto' | 'pocetak' | 'donji'>): [number, number][] =>
  niz.mjesto === 'ostrvo'
    ? []
    : [
        ...prozoriNiza(k, niz.mjesto),
        ...polozaji(niz, niz.donji)
          .filter((e) => jeVisok(e.vrsta))
          .map((e): [number, number] => [e.od, e.do]),
      ]

/** Komad gornjeg reda; „stoji“ su napa, ugaoni i mjesto koje drži prozor ili visoki element. */
export type Komad = { e: Gornji; iz: number; stoji: boolean }
/** Gornji red u komadima: praznina se dijeli tamo gdje prestaje prozor ili visoki, pa se slobodan dio može koristiti. */
export function komadi(
  k: Pick<Kuhinja, 'otvori'>,
  niz: Pick<Niz, 'mjesto' | 'pocetak' | 'donji'>,
  gornji: readonly Gornji[],
): Komad[] {
  const zauzeto = zauzetoGore(k, niz)
  return polozaji(niz, gornji).flatMap(({ vrsta, sirina, i, od, do: doo }): Komad[] => {
    if (vrsta !== 'praznina') return [{ e: { vrsta, sirina }, iz: i, stoji: vrsta === 'napa' || vrsta === 'ugaoni' }]
    const rez = [...new Set([od, doo, ...zauzeto.flat().filter((x) => x > od && x < doo)])].sort((a, b) => a - b)
    const r: Komad[] = []
    for (let q = 1; q < rez.length; q++) {
      const [a, b] = [rez[q - 1] as number, rez[q] as number]
      const stoji = zauzeto.some(([c, d]) => preklapa(a, b, c, d))
      const z = r[r.length - 1]
      if (z && z.stoji === stoji) z.e.sirina += b - a
      else r.push({ e: { vrsta, sirina: b - a }, iz: i, stoji })
    }
    return r
  })
}

/** Da li viseći koje je kupac sam uredio i dalje staju: ne preko prozora i visokih, a napa iznad ploče. */
export function gornjiStaju(
  k: Pick<Kuhinja, 'otvori'>,
  niz: Pick<Niz, 'mjesto' | 'pocetak' | 'donji'>,
  gornji: readonly Gornji[],
): boolean {
  if (niz.mjesto === 'ostrvo') return !gornji.length
  const dolje = polozaji(niz, niz.donji)
  const zauzeto = zauzetoGore(k, niz)
  const gore = polozaji(niz, gornji)
  const kraj = gore.at(-1)?.do ?? niz.pocetak
  if (kraj !== (dolje.at(-1)?.do ?? niz.pocetak)) return false
  return gore.every((e) => {
    if (e.vrsta === 'praznina') return e.sirina > 0
    if (zauzeto.some(([a, b]) => preklapa(e.od, e.do, a, b))) return false
    const ispod = dolje.find((d) => (e.od + e.do) / 2 >= d.od && (e.od + e.do) / 2 < d.do)
    if (e.vrsta === 'napa') return !!ispod && jePloca(ispod.vrsta) && Math.abs(ispod.od + ispod.do - e.od - e.do) <= 6
    if (e.vrsta === 'ugaoni') return ispod?.vrsta === 'ugaoni' && ispod.od === e.od
    return true
  })
}
