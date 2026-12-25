// Pet oblika kuhinje u zadatoj prostoriji: gdje niz može da stoji, i koji raspored je najbolji a bez ijednog upozorenja.
import {
  DUBINA,
  DUBINA_OSTRVA,
  duzinaZida,
  GRANICE,
  type Izbor,
  type Kuhinja,
  type Mjesto,
  type Niz,
  OBLICI,
  type Oblik,
  type Otvor,
  type Prostor,
  polozaji,
  preklapa,
  type Tacka,
  UGAO,
  type Uredjaj,
  type Uredjaji,
  VISINA_PLOCE,
  type VrstaDonjeg,
  type Zid,
} from '../model.ts'
import { PROLAZ, provjeri } from '../pravila.ts'
import { gornjiZa, type Kraj, kandidati, type Nacin, type ZahtjevNiza } from './niz.ts'

export type Zahtjev = {
  oblik: Oblik
  prostor: Prostor
  otvori: Otvor[]
  voda: Tacka
  struja: Tacka
  izbor: Izbor
  uredjaji: Uredjaji
  nacin: Nacin
  polazna: string | null
  /** Kad je kupac sam odredio dužinu nekog niza. */
  zeljeno?: Partial<Record<Mjesto, { pocetak: number; duzina: number }>>
}
export type Razlog = {
  kod: 'uzak' | 'plitak' | 'zauzet' | 'ne-staje'
  treba?: number
  ima?: number
  najblizi: Oblik | null
}
/** Šta je drugačije od unosa: izostavljen uređaj, sudopera dalje od vode, rerna ispod ploče. */
export type Promjena =
  | { kod: 'izostavljeno'; uredjaj: Uredjaj }
  | { kod: 'voda'; cm: number }
  | { kod: 'rerna-dolje' }
  | { kod: 'bez-nape' }
  | { kod: 'masina-uska' }
  | { kod: 'zaobidjeno'; otvor: Otvor['vrsta']; cm: number }

type Dio = { mjesto: Mjesto; pocetak: number; duzina: number; lijevo: Kraj; desno: Kraj; odmak?: number }
type Interval = [number, number]

/** Najmanji zid ili krak, i najveći krak koji sajt sam predlaže (sa uglom). */
const NAJMANJE = 180
const KRAK_DO = 300
/** U treba nešto dublju prostoriju: oba kraka moraju da prime bar po dva elementa. */
const U_DUBINA = 210
const DOVRATNIK = 5
/** Prolaz koji sajt sam predlaže: otvorena mašina (60) i ladica preko puta (45) tek tada ne smetaju jedna drugoj. */
const PROLAZ_PREDLOG = PROLAZ + 5
const OSTRVO = { od: 120, do: 250, bok: 75 }

const nizak = (o: Otvor) => o.vrsta === 'vrata' || o.parapet < VISINA_PLOCE
/** Susjedni zid i na kom kraju se dodiruju, za početak i za kraj zida. */
const susjedi = (p: Prostor, z: Zid): { zid: Zid; naPocetku: boolean; duz: number }[] => {
  const uz = (zid: Zid, uPocetku: boolean) => ({ zid, naPocetku: uPocetku, duz: duzinaZida(p, zid) })
  if (z === 0) return [uz(3, true), uz(1, true)]
  if (z === 2) return [uz(3, false), uz(1, false)]
  if (z === 1) return [uz(0, false), uz(2, false)]
  return [uz(0, true), uz(2, true)]
}

/** Dijelovi zida na kojima mogu da stoje donji elementi. */
export function slobodno(p: Prostor, otvori: Otvor[], z: Zid): Interval[] {
  const D = duzinaZida(p, z)
  const zauzeto: Interval[] = otvori
    .filter((o) => o.zid === z && nizak(o))
    .map((o) => [o.od - DOVRATNIK, o.od + o.sirina + DOVRATNIK])
  susjedi(p, z).forEach((s, kraj) => {
    for (const o of otvori.filter((o) => o.zid === s.zid && nizak(o))) {
      const doUgla = s.naPocetku ? o.od : s.duz - o.od - o.sirina
      if (doUgla >= DUBINA + DOVRATNIK) continue
      // kroz vrata se prolazi, a pored niskog prozora je dovoljno da element ne stoji ispred stakla
      const mjesta = o.vrsta === 'vrata' ? Math.max(90, o.sirina) : 30
      zauzeto.push(kraj === 0 ? [0, mjesta] : [D - mjesta, D])
    }
  })
  let r: Interval[] = [[0, D]]
  for (const [a, b] of zauzeto)
    r = r.flatMap(([c, d]) =>
      preklapa(a, b, c, d)
        ? (
            [
              [c, a],
              [b, d],
            ] as Interval[]
          ).filter(([x, y]) => y - x > 0)
        : [[c, d] as Interval],
    )
  return r.sort((x, y) => x[0] - y[0])
}
const najduzi = (s: Interval[]) => s.reduce<Interval>((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a), [0, 0])
const duz = ([a, b]: Interval) => b - a

type Mjerila = Pick<Zahtjev, 'oblik' | 'prostor' | 'otvori'>
/** Moguće postavke nizova za oblik, bez sadržaja; prazno kad ne staje. */
function postavke(z: Mjerila & Pick<Zahtjev, 'zeljeno'>): Dio[][] {
  const { prostor: p, otvori } = z
  const W = p.sirina
  const zelja = (m: Mjesto, [a, b]: Interval): Interval => {
    const x = z.zeljeno?.[m]
    return x ? [Math.max(a, x.pocetak), Math.min(b, x.pocetak + x.duzina)] : [a, b]
  }
  const kraj = (uz: boolean): Kraj => (uz ? 'zid' : 'otvoren')
  const ravan = (m: Zid, s: Interval, najvise = 600): Dio => {
    const [a, b] = zelja(m, s)
    const d = Math.min(b - a, najvise)
    return { mjesto: m, pocetak: a, duzina: d, lijevo: kraj(a === 0), desno: kraj(a + d === duzinaZida(p, m)) }
  }
  const s0 = slobodno(p, otvori, 0)
  const krak = (m: 1 | 3): Dio | null => {
    const s = slobodno(p, otvori, m)[0]
    if (s?.[0] !== 0 || s[1] < NAJMANJE) return null
    const b = Math.min(zelja(m, [UGAO, s[1]])[1], z.zeljeno?.[m] ? 600 : KRAK_DO)
    if (b - UGAO < 60) return null
    return { mjesto: m, pocetak: UGAO, duzina: b - UGAO, lijevo: 'uzUgao', desno: kraj(b === p.dubina) }
  }
  if (z.oblik === 'zid')
    return s0
      .filter((s) => duz(s) >= NAJMANJE)
      .sort((a, b) => duz(b) - duz(a))
      .map((s) => [ravan(0, s)])
  if (z.oblik === 'L') {
    const r: Dio[][] = []
    for (const m of [1, 3] as const) {
      const k = krak(m)
      const s = s0.find(([a, b]) => (m === 1 ? b === W : a === 0))
      if (!k || !s || duz(s) < NAJMANJE) continue
      const g = ravan(0, s)
      if (m === 1 ? g.pocetak + g.duzina !== W : g.pocetak !== 0) continue
      r.push([{ ...g, ...(m === 1 ? { desno: 'ugao' as const } : { lijevo: 'ugao' as const }) }, k])
    }
    return r
  }
  if (z.oblik === 'U') {
    const [k1, k3] = [krak(1), krak(3)]
    if (!k1 || !k3 || p.dubina < U_DUBINA || W < 2 * DUBINA + PROLAZ_PREDLOG || duz(s0[0] ?? [0, 0]) !== W) return []
    return [[{ mjesto: 0, pocetak: 0, duzina: W, lijevo: 'ugao', desno: 'ugao' }, k1, k3]]
  }
  const a = najduzi(s0)
  if (duz(a) < NAJMANJE) return []
  if (z.oblik === 'paralelna') {
    const b = najduzi(slobodno(p, otvori, 2))
    if (duz(b) < 120 || p.dubina < 2 * DUBINA + PROLAZ_PREDLOG) return []
    return [[ravan(0, a), ravan(2, b, 360)]]
  }
  const slobodnaDubina = p.dubina - DUBINA - DUBINA_OSTRVA - 90
  if (W < OSTRVO.od + 2 * OSTRVO.bok || slobodnaDubina < PROLAZ_PREDLOG) return []
  const o = z.zeljeno?.ostrvo
  const d = Math.min(o?.duzina ?? OSTRVO.do, W - 2 * OSTRVO.bok)
  const g = ravan(0, a)
  const x = o?.pocetak ?? Math.round(g.pocetak + g.duzina / 2 - d / 2)
  return [
    [
      g,
      {
        mjesto: 'ostrvo',
        pocetak: Math.max(OSTRVO.bok, Math.min(W - OSTRVO.bok - d, x)),
        duzina: Math.floor(d / 5) * 5,
        odmak: DUBINA + Math.min(115, slobodnaDubina),
        lijevo: 'otvoren',
        desno: 'otvoren',
      },
    ],
  ]
}

/** Da li oblik staje; null znači da staje, inače razlog i najbliži oblik koji staje (FR-031). */
export function staje(z: Mjerila): Razlog | null {
  if (postavke(z).length) return null
  const { sirina: W, dubina: B } = z.prostor
  const najblizi = OBLICI.find((o) => o !== z.oblik && postavke({ ...z, oblik: o }).length > 0) ?? null
  const siri = { zid: 180, L: 180, U: 225, paralelna: 180, ostrvo: 270 }[z.oblik]
  const dublje = { zid: GRANICE.dubina[0], L: 180, U: U_DUBINA, paralelna: 225, ostrvo: 350 }[z.oblik]
  if (W < siri) return { kod: 'uzak', treba: siri, ima: W, najblizi }
  if (B < dublje) return { kod: 'plitak', treba: dublje, ima: B, najblizi }
  return { kod: 'zauzet', treba: siri, ima: duz(najduzi(slobodno(z.prostor, z.otvori, 0))), najblizi }
}

type Oprema = { visoki: VrstaDonjeg[]; ploca: ZahtjevNiza['ploca']; masina: boolean }
/** Od potpune opreme ka manjoj: prvo rerna pod ploču, pa bez mašine, pa bez frižidera. */
function opreme(z: Zahtjev, ukupno: number): Oprema[] {
  const ima = (u: Uredjaj) => z.uredjaji.vrste.includes(u)
  const f: VrstaDonjeg[] = ima('frizider') ? ['frizider'] : []
  const m = ima('masina')
  const r: Oprema[] = []
  const dodaj = (visoki: VrstaDonjeg[], ploca: Oprema['ploca'], masina: boolean) => {
    if (!r.some((x) => x.ploca === ploca && x.masina === masina && x.visoki.join() === visoki.join()))
      r.push({ visoki, ploca, masina })
  }
  if (!ima('ploca')) {
    const t: VrstaDonjeg[] = ima('rerna') ? [...f, 'rerna'] : f
    for (const v of [t, f, []]) for (const x of [m, false]) dodaj(v, null, x)
    return r
  }
  const dolje = ima('rerna') ? 'ploca-rerna' : 'ploca'
  if (ima('rerna') && z.nacin === 'ladice' && ukupno >= 400) {
    dodaj([...f, 'rerna'], 'ploca', m)
  }
  for (const v of [f, []]) for (const x of [m, false]) dodaj(v, dolje, x)
  return r
}

export type Slozeno = { kuhinja: Kuhinja; promjene: Promjena[] }
const NAJVISE_PROVJERA = 500

export function slozi(z: Zahtjev): Slozeno | { razlog: Razlog } {
  const sve = postavke(z)
  if (!sve.length) return { razlog: staje(z) ?? { kod: 'ne-staje', najblizi: null } }
  const ukupno = Math.max(...sve.map((p) => p.reduce((s, d) => s + d.duzina, 0)))
  for (const op of opreme(z, ukupno)) {
    const nadjeno = najbolje(z, sve, op)
    if (nadjeno) return { kuhinja: nadjeno, promjene: promjene(z, nadjeno) }
  }
  const najblizi =
    OBLICI.find((o) => o !== z.oblik && postavke({ ...z, oblik: o, zeljeno: undefined }).length > 0) ?? null
  return { razlog: { kod: 'ne-staje', najblizi } }
}

function najbolje(z: Zahtjev, sve: Dio[][], op: Oprema): Kuhinja | null {
  const kombinacije: { c: number; nizovi: Niz[] }[] = []
  const kes = new Map<string, ReturnType<typeof kandidati>>()
  const napa = z.uredjaji.vrste.includes('napa')
  for (const [br, dijelovi] of sve.entries()) {
    const mjesta = dijelovi.map((d) => d.mjesto)
    const zaVisoke = dijelovi
      .filter(
        (d) =>
          d.mjesto !== 'ostrvo' &&
          (d.lijevo === 'zid' || d.lijevo === 'otvoren' || d.desno === 'zid' || d.desno === 'otvoren'),
      )
      .map((d) => d.mjesto)
    for (const naSud of mjesta.filter((m) => m !== 'ostrvo'))
      for (const naPl of op.ploca ? mjesta : [null])
        for (const naVis of op.visoki.length ? zaVisoke : [null]) {
          // rerna ispod ploče na ostrvu nema smisla bez napajanja sa zida, pa takva ploča ostaje na zidu
          if (naPl === 'ostrvo' && op.ploca === 'ploca-rerna') continue
          let c = br * 2
          if (naSud !== z.voda.zid) c += mjesta.includes(z.voda.zid) ? 14 : naSud === 0 ? 0 : 3
          if (z.oblik === 'ostrvo' && naPl === 0) c += 8
          if (z.oblik !== 'ostrvo' && dijelovi.length > 1 && naPl === naSud) c += 3
          if (naVis !== null && naVis !== 0 && z.oblik === 'L') c += 2
          const po = dijelovi.map((d) => {
            const zid = d.mjesto === 'ostrvo' ? null : d.mjesto
            const naZidu = z.otvori.filter((o) => o.zid === zid)
            const rel = (o: Otvor): Interval => [o.od - d.pocetak, o.od + o.sirina - d.pocetak]
            const q: ZahtjevNiza = {
              duzina: d.duzina,
              lijevo: d.lijevo,
              desno: d.desno,
              sudopera: naSud === d.mjesto,
              masina: naSud === d.mjesto && op.masina,
              ploca: naPl === d.mjesto ? op.ploca : null,
              visoki: naVis === d.mjesto ? op.visoki : [],
              napa: napa && zid !== null,
              nacin: z.nacin,
              voda: z.voda.zid === zid ? z.voda.od - d.pocetak : null,
              struja: z.struja.zid === zid ? z.struja.od - d.pocetak : null,
              bezVisokih: naZidu.map(rel),
              prozori: naZidu.map(rel),
            }
            const kljuc = `${br}|${d.mjesto}|${q.sudopera}|${q.ploca}|${q.visoki.length}`
            let k = kes.get(kljuc)
            if (!k) {
              k = kandidati(q, dijelovi.length > 2 ? 7 : 14)
              kes.set(kljuc, k)
            }
            return k
          })
          if (po.some((x) => !x.length)) continue
          const idi = (i: number, cc: number, nizovi: Niz[]) => {
            const d = dijelovi[i]
            if (!d) {
              kombinacije.push({ c: cc, nizovi })
              return
            }
            for (const x of po[i] ?? [])
              idi(i + 1, cc + x.cijena, [
                ...nizovi,
                {
                  mjesto: d.mjesto,
                  pocetak: d.pocetak,
                  duzina: d.duzina,
                  ...(d.odmak ? { odmak: d.odmak } : {}),
                  donji: x.donji,
                  gornji: [],
                },
              ])
          }
          idi(0, c, [])
        }
  }
  kombinacije.sort((a, b) => a.c - b.c)
  for (const { nizovi } of kombinacije.slice(0, NAJVISE_PROVJERA)) {
    const k: Kuhinja = {
      oblik: z.oblik,
      prostor: z.prostor,
      otvori: z.otvori,
      voda: z.voda,
      struja: z.struja,
      nizovi: nizovi.map((n) => ({ ...n, gornji: gornjiZa(z, n) })),
      izbor: z.izbor,
      uredjaji: z.uredjaji,
      polazna: z.polazna,
    }
    if (!provjeri(k).length) return k
  }
  return null
}

/** Uređaji koji su stvarno u kuhinji. Frižider, rerna i ostalo što nije stalo ne ulazi u cijenu. */
export function ugradjeni(k: Kuhinja): Uredjaj[] {
  const d = new Set(k.nizovi.flatMap((n) => n.donji.map((e) => e.vrsta)))
  const g = k.nizovi.some((n) => n.gornji.some((e) => e.vrsta === 'napa'))
  const ima: Record<Uredjaj, boolean> = {
    frizider: d.has('frizider'),
    rerna: d.has('rerna') || d.has('ploca-rerna'),
    ploca: d.has('ploca') || d.has('ploca-rerna'),
    napa: g,
    masina: d.has('masina'),
  }
  return k.uredjaji.vrste.filter((u) => ima[u])
}

function promjene(z: Zahtjev, k: Kuhinja): Promjena[] {
  const r: Promjena[] = []
  const ima = ugradjeni(k)
  const naOstrvu = k.nizovi.some((n) => n.mjesto === 'ostrvo' && n.donji.some((e) => e.vrsta === 'ploca'))
  for (const u of z.uredjaji.vrste)
    if (!ima.includes(u)) r.push(u === 'napa' && naOstrvu ? { kod: 'bez-nape' } : { kod: 'izostavljeno', uredjaj: u })
  for (const n of k.nizovi)
    for (const e of polozaji(n, n.donji)) {
      if (e.vrsta === 'sudopera' && n.mjesto === z.voda.zid) {
        const cm = Math.round(Math.abs((e.od + e.do) / 2 - z.voda.od))
        if (cm > e.sirina / 2) r.push({ kod: 'voda', cm })
      } else if (e.vrsta === 'sudopera') r.push({ kod: 'voda', cm: 0 })
      if (e.vrsta === 'masina' && e.sirina === 45) r.push({ kod: 'masina-uska' })
      if (e.vrsta === 'ploca-rerna' && z.nacin === 'ladice') r.push({ kod: 'rerna-dolje' })
    }
  const g = k.nizovi.find((n) => n.mjesto === 0)
  if (g && !z.zeljeno?.[0])
    for (const o of z.otvori.filter((o) => o.zid === 0 && nizak(o)))
      r.push({ kod: 'zaobidjeno', otvor: o.vrsta, cm: z.prostor.sirina - g.duzina })
  return r
}
