// Kuhinja pročitana sa slike postaje kuhinja iz konfiguratora: isti redoslijed, naše širine, bez ijednog upozorenja (FR-087).

import { ispravi } from './ispravke.ts'
import {
  DOZVOLJENE,
  type Donji,
  duzinaZida,
  type Gornji,
  type Izbor,
  jePloca,
  jeVisok,
  type Kuhinja,
  type Mjesto,
  type Niz,
  type Oblik,
  type Otvor,
  POPUNA_DO,
  type Prostor,
  polozaji,
  preklapa,
  UGAO,
  type Uredjaj,
  VISINA_PLOCE,
  type VrstaDonjeg,
  type Zid,
  zbir,
} from './model.ts'
import { provjeri } from './pravila.ts'
import { slozi } from './raspored/oblici.ts'

export const GORE = ['viseci', 'police', 'podizna', 'napa', 'prozor', 'nista'] as const
export type Gore = (typeof GORE)[number]
/** Jedan donji ili visoki element sa slike i ono što je iznad njega. */
export type SaSlike = { vrsta: VrstaDonjeg; sirina: number; gore: Gore }
/** Krakovi se nabrajaju od ugla, ostalo slijeva kako se vidi na slici. */
export type Redovi = Record<'glavni' | 'desni' | 'lijevi' | 'naspram' | 'ostrvo', SaSlike[]>
export type Izvor = { redovi: Redovi; izbor: Izbor }
export type SaSlikeKuhinja = {
  kuhinja: Kuhinja
  /** Raspored nije mogao da ostane kao na slici, pa ga je složio sajt. */
  iznova: boolean
  /** Na slici ima dio koji naši oblici nemaju, npr. L sa ostrvom. */
  bezDijela: boolean
}

export const ZID_SA_SLIKE = [180, 600] as const
const KRAK = [90, 510] as const
/** Krak se na slikama skoro uvijek završava slobodno, a ne u zidu. */
const IZA_KRAKA = 100
/** Soba je bar ovoliko široka: kraći niz ne znači i uzak prostor, a sa strane se kuhinja vidi kao na slici. */
const SOBA = { L: 420, zid: 360, ostrvo: 420 } as const
const uz = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v))
const RASTE = new Set<VrstaDonjeg>(['ladice', 'vrata', 'tri-ladice', 'ladica-vrata', 'police'])
const [NAJUZE, NAJSIRE] = [30, 100]

/** Širine se razvuku ili suze na zadatu dužinu; kad ne može, izostaje najuži običan element. Null: ne staje. */
export function naDuzinu(red: readonly SaSlike[], duzina: number): SaSlike[] | null {
  let r = red
    .filter((e) => e.vrsta !== 'popuna' && e.vrsta !== 'praznina' && e.vrsta !== 'ugaoni')
    .map((e) => {
      if (RASTE.has(e.vrsta)) return { ...e, sirina: uz(Math.round(e.sirina), [NAJUZE, NAJSIRE]) }
      const d = DOZVOLJENE[e.vrsta] ?? [60]
      const sirina = d.reduce((a, b) => (Math.abs(b - e.sirina) < Math.abs(a - e.sirina) ? b : a))
      return { ...e, sirina }
    })
  for (let krug = 0; krug < 40; krug++) {
    const obicni = r.filter((e) => RASTE.has(e.vrsta))
    const ostalo = duzina - zbir(r) + zbir(obicni)
    if (obicni.length * NAJUZE <= ostalo) {
      if (obicni.length * NAJSIRE >= ostalo) return podijeli(r, ostalo)
      const visak = ostalo - obicni.length * NAJSIRE
      if (visak <= POPUNA_DO) {
        r = podijeli(r, ostalo - visak)
        const popuna: SaSlike = {
          vrsta: 'popuna',
          sirina: visak,
          gore: r.at(-1)?.gore === 'viseci' ? 'viseci' : 'nista',
        }
        return visak ? [...r, popuna] : r
      }
      // širok zid: najširi običan element se podijeli, a kad ga nema, dodaju se ladice uz kraj
      const i = r.reduce((n, e, q) => (RASTE.has(e.vrsta) && e.sirina > (r[n]?.sirina ?? 0) ? q : n), -1)
      const novi: SaSlike =
        i < 0
          ? { vrsta: 'ladice', sirina: 60, gore: r.some((e) => e.gore === 'viseci') ? 'viseci' : 'nista' }
          : { ...(r[i] as SaSlike) }
      r = r.toSpliced(i < 0 ? r.length : i, 0, novi)
      continue
    }
    const najuzi = [...obicni].sort((a, b) => a.sirina - b.sirina)[0]
    if (!najuzi) return null
    r = r.filter((e) => e !== najuzi)
  }
  return null
}
/** Obični elementi zajedno zauzmu tačno „ukupno“, a odnos širina ostaje kao na slici. */
function podijeli(red: SaSlike[], ukupno: number): SaSlike[] {
  const r = red.map((e) => ({ ...e }))
  const o = r.filter((e) => RASTE.has(e.vrsta))
  if (!o.length) return r
  const k = ukupno / zbir(o)
  for (const e of o) e.sirina = uz(Math.round((e.sirina * k) / 5) * 5, [NAJUZE, NAJSIRE])
  for (let i = 0, razlika = ukupno - zbir(o); razlika && i < 2000; i++) {
    const e = o[i % o.length] as SaSlike
    const korak = Math.sign(razlika) * Math.min(5, Math.abs(razlika))
    const s = uz(e.sirina + korak, [NAJUZE, NAJSIRE])
    razlika -= s - e.sirina
    e.sirina = s
  }
  return r
}

const PROZOR = { parapet: 105, visina: 125, rub: 5 }
/** Prozor je tamo gdje su elementi iznad kojih je na slici prozor. */
function prozorIznad(red: readonly SaSlike[], pocetak: number, zid: Zid): Otvor[] {
  const e = polozaji({ pocetak }, red).filter((x) => x.gore === 'prozor' && !jeVisok(x.vrsta))
  if (!e.length) return []
  const od = (e[0]?.od ?? 0) + PROZOR.rub
  let doo = e[0]?.do ?? 0
  for (const x of e) if (x.od === doo) doo = x.do
  const sirina = doo - PROZOR.rub - od
  return sirina < 40 ? [] : [{ vrsta: 'prozor', zid, od, sirina, parapet: PROZOR.parapet, visina: PROZOR.visina }]
}

/** Viseći tačno iznad donjih, onako kako je na slici. */
function gornji(k: Kuhinja, n: Niz): Gornji[] {
  if (n.mjesto === 'ostrvo') return []
  const prozori = k.otvori.filter((o) => o.zid === n.mjesto && o.parapet + o.visina > VISINA_PLOCE)
  const r: Gornji[] = []
  const stavi = (vrsta: Gornji['vrsta'], sirina: number) => {
    const z = r.at(-1)
    if (sirina <= 0) return
    if (vrsta === 'praznina' && z?.vrsta === vrsta) z.sirina += sirina
    else r.push({ vrsta, sirina })
  }
  const red = polozaji(n, n.donji as (Donji & { gore?: Gore })[])
  // element koji je dodala ispravka nema ništa sa slike, pa iznad njega ide kao i kod ostalih
  const obicno: Gore =
    red.some((e) => e.gore === 'viseci' && e.vrsta !== 'ugaoni') || red.every((e) => !e.gore) ? 'viseci' : 'nista'
  for (const [i, e] of red.entries()) {
    const gore = e.gore ?? obicno
    const s = e.sirina
    if (jeVisok(e.vrsta) || prozori.some((o) => preklapa(e.od, e.do, o.od, o.od + o.sirina))) stavi('praznina', s)
    else if (e.vrsta === 'ugaoni') {
      // ugaoni viseći ima smisla samo kad se viseći nastavljaju pored njega
      const krak = k.nizovi.find((x) => x.mjesto === (i ? 1 : 3))?.donji as SaSlike[] | undefined
      const ima = [red[i ? i - 1 : 1], krak?.[0]].some((x) => {
        const g = x && !jeVisok(x.vrsta) ? (x.gore ?? obicno) : 'nista'
        return g === 'viseci' || g === 'podizna'
      })
      stavi(ima ? 'ugaoni' : 'praznina', s)
    } else if (gore === 'nista' || gore === 'prozor') stavi('praznina', s)
    else if (jePloca(e.vrsta)) {
      const w = s >= 90 ? 90 : 60
      const rub = Math.floor((s - w) / 2)
      const uska = red[i - 1]?.gore === 'viseci' ? 'popuna' : 'praznina'
      stavi(uska, rub)
      stavi('napa', w)
      stavi(uska, s - w - rub)
    } else if (e.vrsta === 'popuna') stavi('popuna', s)
    else if (gore === 'police') stavi('police-gore', s)
    else if (gore === 'podizna' && s >= 40) stavi('podizna', s)
    else stavi(s >= 20 ? 'viseci' : 'police-gore', s)
  }
  return r
}
const saGornjim = (k: Kuhinja): Kuhinja => ({ ...k, nizovi: k.nizovi.map((n) => ({ ...n, gornji: gornji(k, n) })) })
const samoMjere = (k: Kuhinja): Kuhinja => ({
  ...k,
  nizovi: k.nizovi.map((n) => ({ ...n, donji: n.donji.map(({ vrsta, sirina }) => ({ vrsta, sirina })) })),
})

/** Jedna sudopera i jedna ploča u cijeloj kuhinji; ono što se na slici ne vidi dolazi na mjesto gdje ga ima smisla. */
function uredno(redovi: Redovi): Redovi {
  const vidjeno = new Set<string>()
  const jedan = (e: SaSlike): SaSlike => {
    const v = jePloca(e.vrsta) ? 'ploca' : e.vrsta
    if (!['sudopera', 'ploca', 'masina', 'frizider'].includes(v)) return e
    if (vidjeno.has(v)) return { ...e, vrsta: jeVisok(v) ? 'ostava' : 'ladice' }
    vidjeno.add(v)
    return e
  }
  const r = Object.fromEntries(Object.entries(redovi).map(([m, red]) => [m, red.map(jedan)])) as Redovi
  if (!vidjeno.has('sudopera')) {
    const mjesta = r.glavni.flatMap((e, i) => (RASTE.has(e.vrsta) && e.sirina >= 45 ? [i] : []))
    const ploca = r.glavni.findIndex((e) => jePloca(e.vrsta))
    const i =
      mjesta.find((q) => r.glavni[q]?.gore === 'prozor') ??
      mjesta.sort((a, b) => Math.abs(b - ploca) - Math.abs(a - ploca))[0]
    if (i !== undefined) r.glavni[i] = { ...(r.glavni[i] as SaSlike), vrsta: 'sudopera' }
  }
  if (!vidjeno.has('ploca')) {
    // što dalje od sudopere, u najdužem redu koji ima mjesta
    const [red, mjesta] = [r.glavni, r.lijevi, r.desni, r.naspram]
      .map((red) => [red, red.flatMap((e, i) => (RASTE.has(e.vrsta) && e.sirina >= 45 ? [i] : []))] as const)
      .reduce((a, b) => (b[1].length > a[1].length ? b : a))
    const voda = red.findIndex((e) => e.vrsta === 'sudopera')
    const i = [...mjesta].sort((a, b) => Math.abs(b - voda) - Math.abs(a - voda))[0]
    if (i !== undefined) red[i] = { ...(red[i] as SaSlike), vrsta: 'ploca' }
  }
  return r
}

const vrsteUredjaja = (redovi: SaSlike[][]): Uredjaj[] => {
  const sve = redovi.flat()
  const ima = (...v: VrstaDonjeg[]) => sve.some((e) => v.includes(e.vrsta))
  const r: Uredjaj[] = []
  if (ima('frizider')) r.push('frizider')
  if (ima('rerna', 'ploca-rerna')) r.push('rerna')
  if (ima('ploca', 'ploca-rerna')) r.push('ploca')
  if (sve.some((e) => jePloca(e.vrsta) && e.gore !== 'nista' && e.gore !== 'prozor')) r.push('napa')
  if (ima('masina')) r.push('masina')
  return r
}

/** duzina: glavni zid koji je kupac upisao; bez nje važi procjena sa slike. */
export function izSlike({ redovi, izbor }: Izvor, duzina: number | null = null): SaSlikeKuhinja | null {
  const [desni, lijevi, naspram, ostrvo] = [redovi.desni, redovi.lijevi, redovi.naspram, redovi.ostrvo].map(
    (x) => x.length > 0,
  )
  const oblik: Oblik = desni && lijevi ? 'U' : desni || lijevi ? 'L' : naspram ? 'paralelna' : ostrvo ? 'ostrvo' : 'zid'
  // L ili U sa ostrvom nemamo: zidovi ostaju kao na slici, jer se po njima kuhinja prepoznaje, a izostaje ostrvo
  const bezDijela = (ostrvo && oblik !== 'ostrvo') || (naspram && (oblik === 'L' || oblik === 'U'))
  const r = uredno({
    ...redovi,
    naspram: oblik === 'paralelna' ? redovi.naspram : [],
    ostrvo: oblik === 'ostrvo' ? redovi.ostrvo : [],
  })
  const krakovi = oblik === 'L' || oblik === 'U'
  const uglova = oblik === 'U' ? 2 : oblik === 'L' ? 1 : 0

  const izSlika = zbir(r.glavni) + uglova * UGAO
  // dužina koju kupac upiše je najduži zid, a na slici to može biti i krak
  const krakSaUglom = krakovi ? UGAO + Math.max(zbir(r.desni), zbir(r.lijevi)) : 0
  const naKraku = duzina !== null && krakSaUglom > izSlika
  const L = Math.round(
    uz((naKraku ? null : duzina) ?? Math.round(izSlika / 10) * 10, [
      oblik === 'U' ? 225 : ZID_SA_SLIKE[0],
      ZID_SA_SLIKE[1],
    ]),
  )
  const krak = (red: SaSlike[]) =>
    naKraku && zbir(red) + UGAO === krakSaUglom ? duzina - UGAO : Math.round(uz(zbir(red), KRAK) / 10) * 10
  const dOstrva = Math.round(uz(zbir(r.ostrvo), [120, 250]) / 10) * 10
  const najduziKrak = Math.max(desni ? krak(r.desni) : 0, lijevi ? krak(r.lijevi) : 0)
  const prostor: Prostor = {
    sirina:
      oblik === 'ostrvo'
        ? Math.max(L, dOstrva + 150, SOBA.ostrvo)
        : (oblik === 'L' || oblik === 'zid') && (duzina === null || naKraku)
          ? Math.max(L, SOBA[oblik])
          : L,
    dubina:
      oblik === 'ostrvo'
        ? 480
        : oblik === 'paralelna'
          ? 280
          : krakovi
            ? Math.max(300, UGAO + najduziKrak + IZA_KRAKA)
            : 300,
    visina: 260,
  }
  const plan: Plan[] = [
    // uz desni krak glavni niz počinje dalje od lijevog zida, da se u uglu sastanu
    { mjesto: 0, pocetak: oblik === 'L' && desni ? prostor.sirina - L : 0, duzina: L, red: r.glavni },
  ]
  if (krakovi && desni) plan.push({ mjesto: 1, pocetak: UGAO, duzina: krak(r.desni), red: r.desni })
  if (krakovi && lijevi) plan.push({ mjesto: 3, pocetak: UGAO, duzina: krak(r.lijevi), red: r.lijevi })
  if (oblik === 'paralelna') {
    const d = Math.min(L, Math.round(uz(zbir(r.naspram), [120, 360])))
    plan.push({ mjesto: 2, pocetak: 0, duzina: d, red: r.naspram })
  }
  if (oblik === 'ostrvo') {
    const pocetak = Math.round(uz(L / 2 - dOstrva / 2, [75, prostor.sirina - 75 - dOstrva]))
    plan.push({ mjesto: 'ostrvo', pocetak, duzina: dOstrva, red: r.ostrvo, odmak: 175 })
  }
  const vrste = vrsteUredjaja(plan.map((p) => p.red))
  const osnova: Omit<Kuhinja, 'nizovi' | 'otvori'> = {
    oblik,
    prostor,
    voda: { zid: 0, od: Math.round(L / 3) },
    struja: { zid: 0, od: Math.round((L * 2) / 3) },
    izbor,
    uredjaji: { klasa: 'srednja', vrste, uCijeni: false },
    polazna: null,
  }

  const isti = kaoNaSlici(osnova, plan, !!lijevi && krakovi, !!desni && krakovi, duzina !== null)
  if (isti) return { kuhinja: isti, iznova: false, bezDijela }

  const obicni = plan.flatMap((p) => p.red.filter((e) => e.vrsta === 'ladice' || e.vrsta === 'vrata'))
  const zahtjev = {
    ...osnova,
    otvori: [],
    nacin:
      obicni.filter((e) => e.vrsta === 'ladice').length * 2 >= obicni.length
        ? ('ladice' as const)
        : ('povoljno' as const),
    zeljeno: Object.fromEntries(
      plan.map((p) => [
        p.mjesto,
        // krak se zadaje od zida, sa uglom
        p.mjesto === 1 || p.mjesto === 3
          ? { pocetak: 0, duzina: p.duzina + UGAO }
          : { pocetak: p.pocetak, duzina: p.duzina },
      ]),
    ),
  }
  for (const z of [zahtjev, { ...zahtjev, oblik: 'zid' as const, zeljeno: { 0: { pocetak: 0, duzina: L } } }]) {
    const s = slozi(z)
    if ('kuhinja' in s) return { kuhinja: s.kuhinja, iznova: true, bezDijela: bezDijela || z.oblik !== oblik }
  }
  return null
}

/** Ploča ne smije uz sam zid ni uz visoki element; umjesto da mijenja mjesto, pored nje dođe uzak element. */
function okoPloce(red: SaSlike[], zidLijevo: boolean, zidDesno: boolean): SaSlike[] {
  return red.flatMap((e, i) => {
    if (!jePloca(e.vrsta)) return [e]
    const gore = e.gore === 'napa' ? 'viseci' : e.gore
    const uzak = (susjed: SaSlike | undefined, zid: boolean): SaSlike[] => {
      if (susjed) return jeVisok(susjed.vrsta) ? [{ vrsta: 'flase', sirina: 20, gore }] : []
      return zid ? [{ vrsta: 'vrata', sirina: 30, gore }] : []
    }
    return [...uzak(red[i - 1], zidLijevo), e, ...uzak(red[i + 1], zidDesno)]
  })
}

type Osnova = Omit<Kuhinja, 'nizovi' | 'otvori'>
type Plan = { mjesto: Mjesto; pocetak: number; duzina: number; red: SaSlike[]; odmak?: number }
/** Širina uz ugao, na glavnom zidu i na kraku: rerna i mašina tik uz ugao udarile bi u element na drugom zidu. */
const UZ_UGAO = [
  [0, 0],
  [10, 0],
  [0, 10],
  [30, 0],
  [0, 30],
  [30, 30],
] as const

/** Prvo se traži raspored kom ne treba nijedna ispravka; tek kad ga nema, ispravlja se kao u konfiguratoru. */
function kaoNaSlici(o: Osnova, plan: Plan[], lijevo: boolean, desno: boolean, zadato: boolean): Kuhinja | null {
  for (const [naZidu, naKraku] of lijevo || desno ? UZ_UGAO : []) {
    const dodatak = zadato ? 0 : naZidu * (Number(lijevo) + Number(desno))
    const zid = (plan[0]?.duzina ?? 0) + dodatak
    const prostor = { ...o.prostor, sirina: Math.max(o.prostor.sirina, zid) }
    const siri = plan.map((p) =>
      p.mjesto === 0
        ? { ...p, duzina: zid, pocetak: desno && !lijevo ? prostor.sirina - zid : p.pocetak }
        : { ...p, duzina: p.duzina + (zadato ? 0 : naKraku) },
    )
    if (prostor.sirina > ZID_SA_SLIKE[1]) continue
    const k = redom({ ...o, prostor }, siri, lijevo, desno, [naZidu, naKraku], false)
    if (k) return k
  }
  return redom(o, plan, lijevo, desno, [0, 0], true)
}

function redom(
  osnova: Osnova,
  plan: Plan[],
  ugaoLijevo: boolean,
  ugaoDesno: boolean,
  [naZidu, naKraku]: readonly [number, number],
  popravi: boolean,
): Kuhinja | null {
  /** Uski element uz ugao; viseći dobija samo kad su viseći uz taj ugao i na slici. */
  const uz = (sirina: number, strana: Mjesto): SaSlike[] => {
    if (!sirina) return []
    const zid = plan.find((p) => p.mjesto === 0)?.red
    const krak = plan.find((p) => p.mjesto === strana)?.red
    const ima = [strana === 3 ? zid?.[0] : zid?.at(-1), krak?.[0]].some((x) => x?.gore === 'viseci')
    return [{ vrsta: sirina < NAJUZE ? 'popuna' : 'vrata', sirina, gore: ima ? 'viseci' : 'nista' }]
  }
  const ugao: SaSlike = { vrsta: 'ugaoni', sirina: UGAO, gore: 'viseci' }
  const nizovi: Niz[] = []
  const otvori: Otvor[] = []
  for (const { red, ...p } of plan) {
    const glavni = p.mjesto === 0
    const uglova = glavni ? Number(ugaoLijevo) + Number(ugaoDesno) : 0
    const krak = p.mjesto === 1 || p.mjesto === 3
    const mjesta = p.duzina - uglova * (UGAO + naZidu) - (krak ? naKraku : 0)
    const e = naDuzinu(
      okoPloce(
        red,
        glavni && p.pocetak === 0 && !ugaoLijevo,
        glavni && p.pocetak + p.duzina === osnova.prostor.sirina && !ugaoDesno,
      ),
      mjesta,
    )
    if (!e) return null
    const donji = glavni
      ? [...(ugaoLijevo ? [ugao, ...uz(naZidu, 3)] : []), ...e, ...(ugaoDesno ? [...uz(naZidu, 1), ugao] : [])]
      : [...(krak ? uz(naKraku, p.mjesto) : []), ...e]
    if (p.mjesto !== 'ostrvo') otvori.push(...prozorIznad(donji, p.pocetak, p.mjesto))
    nizovi.push({ ...p, donji, gornji: [] })
  }
  let k = saGornjim({ ...osnova, otvori, nizovi })
  if (!popravi && provjeri(k).length) return null
  for (let i = 0; i < 8; i++) {
    const g = provjeri(k)[0]
    if (!g) break
    const n = ispravi(k, g)
    if (!n) return null
    k = saGornjim(n.kuhinja)
  }
  if (provjeri(k).length) return null
  // voda i struja su tamo gdje su na slici sudopera i ploča
  for (const n of k.nizovi) {
    if (n.mjesto === 'ostrvo') continue
    const zid = n.mjesto
    for (const e of polozaji(n, n.donji)) {
      const od = Math.min(duzinaZida(k.prostor, zid), Math.round((e.od + e.do) / 2))
      if (e.vrsta === 'sudopera') k = { ...k, voda: { zid, od } }
      if (jePloca(e.vrsta)) k = { ...k, struja: { zid, od } }
    }
  }
  return samoMjere(k)
}
