// Budžet: šta u njega staje i gdje se štedi. Mjeri se prema gornjoj procjeni, da kupca ne iznenadi ponuda.
import { cijena, na50, type Polje, ponuda } from './cijena.ts'
import { type Izbor, KLASE, type Kuhinja } from './model.ts'
import { provjeri } from './pravila.ts'
import { saOstrvom } from './uredi.ts'

export type Mjera = {
  polje: Exclude<Polje, 'bojaGore' | 'pod' | 'zid'> | 'led' | 'klasa' | 'ladice' | 'ostrvo' | 'uredjaji'
  na: string
  iznos: number
  kuhinja: Kuhinja
}
type Izmjena = Pick<Mjera, 'polje' | 'na'> & { na_(k: Kuhinja): Kuhinja | null }

const MATERIJALI = ['boja', 'front', 'ploca', 'obloga', 'rucka', 'sudopera', 'slavina'] as const
/** Ovo mijenja kuhinju više od materijala, pa se predlaže tek kad materijali nisu dovoljni. */
const KRAJNJE = new Set<Mjera['polje']>(['ladice', 'ostrvo', 'uredjaji'])

const saIzborom = (izbor: Partial<Izbor>) => (k: Kuhinja) => ({ ...k, izbor: { ...k.izbor, ...izbor } })
/** Najšira ladica ostaje, ostale postaju ormarići sa vratima iste širine. */
function bezLadica(k: Kuhinja): Kuhinja | null {
  const je = (v: string) => v === 'ladice' || v === 'tri-ladice'
  const sve = k.nizovi.flatMap((n) => n.donji.filter((e) => je(e.vrsta)))
  const ostaje = sve.reduce((a, e) => (a && a.sirina >= e.sirina ? a : e), sve[0])
  if (sve.length < 2) return null
  const nova = {
    ...k,
    nizovi: k.nizovi.map((n) => ({
      ...n,
      donji: n.donji.map((e) => (je(e.vrsta) && e !== ostaje ? { ...e, vrsta: 'vrata' as const } : e)),
    })),
  }
  return provjeri(nova).length <= provjeri(k).length ? nova : null
}
function izmjene(k: Kuhinja): Izmjena[] {
  const r: Izmjena[] = MATERIJALI.flatMap((polje) =>
    ponuda(polje)
      .filter((na) => na !== k.izbor[polje] || (polje === 'boja' && na !== k.izbor.bojaGore))
      .map((na) => ({ polje, na, na_: saIzborom(polje === 'boja' ? { boja: na, bojaGore: na } : { [polje]: na }) })),
  )
  r.push({ polje: 'led', na: k.izbor.led ? 'ne' : 'da', na_: saIzborom({ led: !k.izbor.led }) })
  if (k.uredjaji.uCijeni)
    for (const klasa of KLASE)
      if (klasa !== k.uredjaji.klasa)
        r.push({ polje: 'klasa', na: klasa, na_: (x) => ({ ...x, uredjaji: { ...x.uredjaji, klasa } }) })
  return r
}
function krajnje(k: Kuhinja): Izmjena[] {
  const r: Izmjena[] = [{ polje: 'ladice', na: 'vrata', na_: bezLadica }]
  if (k.oblik === 'ostrvo')
    r.push({
      polje: 'ostrvo',
      na: 'ne',
      na_: (x) => {
        const s = saOstrvom(x, false)
        return 'kuhinja' in s ? s.kuhinja : null
      },
    })
  if (k.uredjaji.uCijeni)
    r.push({ polje: 'uredjaji', na: 'ne', na_: (x) => ({ ...x, uredjaji: { ...x.uredjaji, uCijeni: false } }) })
  return r
}
const saIznosom = (k: Kuhinja, x: Izmjena): Mjera[] => {
  const kuhinja = x.na_(k)
  return kuhinja ? [{ polje: x.polje, na: x.na, kuhinja, iznos: na50(cijena(kuhinja).ukupno - cijena(k).ukupno) }] : []
}

export type Ustede = { koraci: Mjera[]; kuhinja: Kuhinja; staje: boolean }
/** Što manje izmjena koje kuhinju spuste u budžet; ako ne može, sve što pomaže. „cuvaj“ je ono što je kupac tražio. */
export function ustede(k: Kuhinja, budzet: number, cuvaj: readonly Mjera['polje'][] = []): Ustede {
  const uzeto: Izmjena[] = []
  let sada = k
  while (cijena(sada).do > budzet) {
    const trazi = (sve: Izmjena[]) =>
      sve
        .filter((x) => !cuvaj.includes(x.polje) && !uzeto.some((q) => q.polje === x.polje))
        .flatMap((x) => saIznosom(sada, x).map((m) => ({ x, m })))
        .filter(({ m }) => m.iznos < 0)
        .sort((a, b) => a.m.iznos - b.m.iznos)
    let moze = trazi(izmjene(sada))
    if (!moze.length) moze = trazi(krajnje(sada))
    // najmanja izmjena koja je dovoljna, inače ona koja najviše pomaže
    const naj = moze.findLast(({ m }) => cijena(m.kuhinja).do <= budzet) ?? moze[0]
    if (!naj) break
    uzeto.push(naj.x)
    sada = naj.m.kuhinja
  }
  const redom = (sve: Izmjena[]) => {
    let kuhinja = k
    const koraci = sve.flatMap((x) => {
      const m = saIznosom(kuhinja, x)
      kuhinja = m[0]?.kuhinja ?? kuhinja
      return m
    })
    return { koraci, kuhinja, staje: cijena(kuhinja).do <= budzet }
  }
  // kad je kasnija izmjena veća, neka ranija možda više nije potrebna; prvo se vraća ono što najviše mijenja kuhinju
  let naj = uzeto
  if (cijena(sada).do <= budzet)
    for (const x of [...uzeto].sort((a, b) => Number(KRAJNJE.has(b.polje)) - Number(KRAJNJE.has(a.polje)))) {
      const bez = naj.filter((q) => q !== x)
      if (redom(bez).staje) naj = bez
    }
  return redom(naj)
}
/** Tri najveća poboljšanja koja, svako za sebe, i dalje staju u budžet. */
export function staJos(k: Kuhinja, budzet: number): Mjera[] {
  const po = new Map<Mjera['polje'], Mjera>()
  for (const x of izmjene(k))
    for (const m of saIznosom(k, x))
      if (m.iznos > (po.get(m.polje)?.iznos ?? 0) && cijena(m.kuhinja).do <= budzet) po.set(m.polje, m)
  return [...po.values()].sort((a, b) => b.iznos - a.iznos).slice(0, 3)
}
