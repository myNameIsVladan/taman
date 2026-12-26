// „Ispravi“: traži najmanju izmjenu koja uklanja upozorenje. Prihvata se samo ako ne pravi novo (FR-044).
import {
  DOZVOLJENE,
  type Donji,
  DUBINA,
  DUBINA_OSTRVA,
  duzinaZida,
  jeVisok,
  type Kuhinja,
  type Mjesto,
  type Niz,
  POPUNA_DO,
  polozaji,
  UGAO,
  type VrstaDonjeg,
  zbir,
} from './model.ts'
import { PROLAZ, provjeri, type Upozorenje } from './pravila.ts'
import { gornjiZa, type Kraj, kandidati } from './raspored/niz.ts'

export type Izmjena =
  | { kod: 'pomjereno'; vrsta: VrstaDonjeg; mjesto: Mjesto; cm: number }
  | { kod: 'sirina'; vrsta: VrstaDonjeg; mjesto: Mjesto; sa: number; na: number }
  | { kod: 'elementi'; mjesto: Mjesto }
  | { kod: 'gornji'; mjesto: Mjesto }
  | { kod: 'ostrvo'; cm: number }
export type Ispravka = { kuhinja: Kuhinja; promjene: Izmjena[] }

const nepomican = (e: Donji) => e.vrsta === 'ugaoni'

/** Kako se niz završava na oba kraja, iz samih mjera. */
export function krajevi(k: Kuhinja, n: Niz): [Kraj, Kraj] {
  if (n.mjesto === 'ostrvo') return ['otvoren', 'otvoren']
  const glavni = k.nizovi.find((x) => x.mjesto === 0)
  const uz = (n.mjesto === 1 || n.mjesto === 3) && n.pocetak === UGAO && glavni?.donji.some(nepomican)
  const kraj = n.pocetak + n.duzina === duzinaZida(k.prostor, n.mjesto)
  return [
    n.donji[0]?.vrsta === 'ugaoni' ? 'ugao' : uz ? 'uzUgao' : n.pocetak === 0 ? 'zid' : 'otvoren',
    n.donji.length > 1 && n.donji[n.donji.length - 1]?.vrsta === 'ugaoni' ? 'ugao' : kraj ? 'zid' : 'otvoren',
  ]
}

/** Isti sadržaj, složen iznova. */
export function presloziNiz(k: Kuhinja, n: Niz, koliko = 16): Donji[][] {
  const [lijevo, desno] = krajevi(k, n)
  const ima = (v: VrstaDonjeg) => n.donji.some((e) => e.vrsta === v)
  const zid = n.mjesto === 'ostrvo' ? null : n.mjesto
  const naZidu = k.otvori
    .filter((o) => o.zid === zid)
    .map((o) => [o.od - n.pocetak, o.od + o.sirina - n.pocetak] as [number, number])
  const ladice = n.donji.filter((e) => e.vrsta === 'ladice').length
  return kandidati(
    {
      duzina: n.duzina,
      lijevo,
      desno,
      sudopera: ima('sudopera'),
      masina: ima('masina') && ima('sudopera'),
      ploca: ima('ploca') ? 'ploca' : ima('ploca-rerna') ? 'ploca-rerna' : null,
      visoki: n.donji.filter((e) => jeVisok(e.vrsta)).map((e) => e.vrsta),
      napa: zid !== null && k.uredjaji.vrste.includes('napa'),
      nacin: ladice * 2 >= n.donji.filter((e) => e.vrsta === 'vrata').length ? 'ladice' : 'povoljno',
      voda: k.voda.zid === zid ? k.voda.od - n.pocetak : null,
      struja: k.struja.zid === zid ? k.struja.od - n.pocetak : null,
      bezVisokih: naZidu,
      prozori: naZidu,
    },
    koliko,
  ).map((x) => x.donji)
}

function* male(n: Niz): Generator<Donji[]> {
  const d = n.donji
  yield d
  const slobodni = d.flatMap((e, i) => (nepomican(e) ? [] : [i]))
  const sa = (f: (x: Donji[]) => void) => {
    const x = d.map((e) => ({ ...e }))
    f(x)
    return x
  }
  // nedozvoljena širina: prva manja, a razlika u popunu
  const lose = d.findIndex((e) => DOZVOLJENE[e.vrsta] && !DOZVOLJENE[e.vrsta]?.includes(e.sirina))
  if (lose >= 0) {
    const e = d[lose] as Donji
    const s = [...(DOZVOLJENE[e.vrsta] ?? [])].reverse().find((x) => x <= e.sirina)
    if (s && e.sirina - s <= POPUNA_DO)
      yield sa((x) => x.splice(lose, 1, { ...e, sirina: s }, { vrsta: 'popuna', sirina: e.sirina - s }))
  }
  const manjak = n.duzina - zbir(d)
  if (manjak > 0 && manjak <= POPUNA_DO) yield [...d, { vrsta: 'popuna', sirina: manjak }]
  // zamjena mjesta
  for (const i of slobodni)
    for (const j of slobodni)
      if (j > i)
        yield sa((x) => {
          ;[x[i], x[j]] = [x[j] as Donji, x[i] as Donji]
        })
  // premještanje jednog elementa
  for (const i of slobodni)
    for (const j of slobodni)
      if (Math.abs(i - j) > 1)
        yield sa((x) => {
          const [e] = x.splice(i, 1)
          x.splice(j, 0, e as Donji)
        })
  // jedan širi, drugi za isto toliko uži
  for (const i of slobodni)
    for (const j of slobodni)
      if (i !== j)
        for (const c of [5, 10, 15, 20, 30]) {
          const [a, b] = [d[i] as Donji, d[j] as Donji]
          const smije = (e: Donji, s: number) =>
            e.vrsta === 'popuna' ? s > 0 && s <= POPUNA_DO : DOZVOLJENE[e.vrsta]?.includes(s)
          if (smije(a, a.sirina + c) && smije(b, b.sirina - c))
            yield sa((x) => {
              ;(x[i] as Donji).sirina += c
              ;(x[j] as Donji).sirina -= c
            })
        }
  // ladice i vrata se otvaraju različito, pa zamjena jednog drugim nekad ukloni sudar
  for (const i of slobodni) {
    const v = d[i]?.vrsta
    if (v === 'ladice' || v === 'vrata')
      yield sa((x) => {
        ;(x[i] as Donji).vrsta = v === 'ladice' ? 'vrata' : 'ladice'
      })
  }
}

const izmjene = (prije: Niz, poslije: Niz): Izmjena[] => {
  const r: Izmjena[] = []
  const mjesto = prije.mjesto
  const [a, b] = [polozaji(prije, prije.donji), polozaji(poslije, poslije.donji)]
  for (const x of a) {
    if (x.vrsta === 'ladice' || x.vrsta === 'vrata' || x.vrsta === 'popuna' || x.vrsta === 'praznina') continue
    const y = b.filter((e) => e.vrsta === x.vrsta)[a.filter((e) => e.vrsta === x.vrsta).indexOf(x)]
    if (!y) continue
    if (y.sirina !== x.sirina) r.push({ kod: 'sirina', vrsta: x.vrsta, mjesto, sa: x.sirina, na: y.sirina })
    const cm = Math.round((y.od + y.do - x.od - x.do) / 2)
    if (Math.abs(cm) >= 5) r.push({ kod: 'pomjereno', vrsta: x.vrsta, mjesto, cm })
  }
  const ostalo = (n: Niz) =>
    n.donji
      .filter((e) => e.vrsta === 'ladice' || e.vrsta === 'vrata' || e.vrsta === 'popuna')
      .map((e) => e.vrsta + e.sirina)
      .join()
  if (ostalo(prije) !== ostalo(poslije)) r.push({ kod: 'elementi', mjesto })
  if (!r.length && JSON.stringify(prije.gornji) !== JSON.stringify(poslije.gornji)) r.push({ kod: 'gornji', mjesto })
  return r
}
/** Koliko je izmjena velika: uređaji i voda se pomjeraju teže od ladica. */
const tezina = (z: Izmjena[]) =>
  z.reduce(
    (s, x) =>
      s + (x.kod === 'pomjereno' ? (x.vrsta === 'sudopera' ? 4 : 2) + Math.abs(x.cm) / 40 : x.kod === 'sirina' ? 2 : 1),
    0,
  )

const brojPo = (u: Upozorenje[], p: string) => u.filter((x) => x.pravilo === p).length

/** null znači da sajt ne umije sam: tada uz upozorenje stoji uputstvo šta kupac može da uradi. */
export function ispravi(k: Kuhinja, u: Upozorenje): Ispravka | null {
  const prije = provjeri(k)
  const bolje = (n: Kuhinja) => {
    const p = provjeri(n)
    return (
      p.length < prije.length &&
      brojPo(p, u.pravilo) < brojPo(prije, u.pravilo) &&
      p.every((x) => brojPo(p, x.pravilo) <= brojPo(prije, x.pravilo))
    )
  }
  if (u.pravilo === 'prolaz') {
    const o = k.nizovi.find((n) => n.mjesto === 'ostrvo')
    if (!o || !u.elementi.some((e) => e.mjesto === 'ostrvo')) return null
    const naspram = k.nizovi.some((n) => n.mjesto === 2) ? DUBINA + PROLAZ : 90
    const najvise = k.prostor.dubina - DUBINA_OSTRVA - naspram
    for (let odmak = DUBINA + PROLAZ; odmak <= najvise; odmak += 5) {
      const n: Kuhinja = { ...k, nizovi: k.nizovi.map((x) => (x === o ? { ...x, odmak } : x)) }
      if (bolje(n)) return { kuhinja: n, promjene: [{ kod: 'ostrvo', cm: odmak - (o.odmak ?? 0) }] }
    }
    return null
  }
  const mjesta = [...new Set(u.elementi.map((e) => e.mjesto))]
  let naj: { t: number; r: Ispravka } | null = null
  const probaj = (n: Niz, donji: Donji[]) => {
    const novi: Niz = { ...n, donji }
    novi.gornji = gornjiZa(k, novi)
    const promjene = izmjene(n, novi)
    const t = tezina(promjene)
    if (!promjene.length || (naj && t >= naj.t)) return
    const kuhinja = { ...k, nizovi: k.nizovi.map((x) => (x === n ? novi : x)) }
    if (bolje(kuhinja)) naj = { t, r: { kuhinja, promjene } }
  }
  for (const m of mjesta) {
    const n = k.nizovi.find((x) => x.mjesto === m)
    if (!n) continue
    for (const d of male(n)) probaj(n, d)
    // složen iznova smije samo ako ništa iz niza ne nestaje
    const stalni = (d: Donji[]) =>
      d
        .filter((e) => e.vrsta !== 'ladice' && e.vrsta !== 'vrata' && e.vrsta !== 'popuna')
        .map((e) => e.vrsta)
        .sort()
        .join()
    for (const d of presloziNiz(k, n, 24)) if (stalni(d) === stalni(n.donji)) probaj(n, d)
  }
  return (naj as { r: Ispravka } | null)?.r ?? null
}
