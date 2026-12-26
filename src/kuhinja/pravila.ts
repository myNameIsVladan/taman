// Pravila kuhinje (spec, „Pravila kuhinje“). Vraća oznake i brojeve; rečenice su u src/tekst.
import {
  DOZVOLJENE,
  DOZVOLJENE_GORE,
  type Donji,
  DUBINA,
  DUBINA_OSTRVA,
  duzinaZida,
  JEDNO_KRILO,
  jePloca,
  jeVisok,
  type Kuhinja,
  type Mjesto,
  type Niz,
  type Otvor,
  POPUNA_DO,
  polozaji,
  preklapa,
  VISINA_PLOCE,
  zbir,
} from './model.ts'
import { smetaVisecim } from './raspored/niz.ts'

export type Pravilo = 'sudar' | 'prolaz' | 'radni-prostor' | 'ploca-uz' | 'masina' | 'sirina' | 'otvor'
export type Gdje = { mjesto: Mjesto; i: number; gore?: boolean }
export type Upozorenje = { pravilo: Pravilo; elementi: Gdje[]; ima?: number; treba?: number }

export const PROLAZ = 100
export const RADNI_PROSTOR = 40
/** Koliko ploča mora biti odmaknuta od visokog elementa i zida; majstor potvrđuje. */
export const PLOCA_OD_ZIDA = 15
/** Koliko izlazi otvorena ladica, odnosno vrata mašine. */
const LADICA = 45
const MASINA = 60
const RUCICA_RERNE = 4
const IZVLACE_SE = new Set<string>(['ladice', 'tri-ladice', 'ladica-vrata', 'flase', 'otpad', 'izvlacna'])
const SA_VRATIMA = new Set<string>(['vrata', 'ladica-vrata', 'sudopera', 'frizider', 'ostava', 'metle'])

type P = ReturnType<typeof polozaji<Donji>>[number]

// ---------- prostor: (u, v) duž zida i od zida, prema (x, z) u sobi ----------
const uSobu = (k: Kuhinja, n: Niz, u: number, v: number): [number, number] => {
  const { sirina, dubina } = k.prostor
  if (n.mjesto === 0) return [u, v]
  if (n.mjesto === 1) return [sirina - v, u]
  if (n.mjesto === 2) return [u, dubina - v]
  if (n.mjesto === 3) return [v, u]
  return [u, (n.odmak ?? 0) + DUBINA - v] // ostrvo je okrenuto zidu kuhinje
}
const izSobe = (k: Kuhinja, n: Niz, x: number, z: number): [number, number] => {
  const { sirina, dubina } = k.prostor
  if (n.mjesto === 0) return [x, z]
  if (n.mjesto === 1) return [z, sirina - x]
  if (n.mjesto === 2) return [x, dubina - z]
  if (n.mjesto === 3) return [z, x]
  return [x, (n.odmak ?? 0) + DUBINA - z]
}
export type Okvir = { x0: number; x1: number; z0: number; z1: number }
export const okvir = (k: Kuhinja, n: Niz, u0: number, u1: number, v0: number, v1: number): Okvir => {
  const [a, b] = uSobu(k, n, u0, v0)
  const [c, d] = uSobu(k, n, u1, v1)
  return { x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d) }
}
export const presjek = (a: Okvir, b: Okvir): Okvir | null => {
  const r = { x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), z0: Math.max(a.z0, b.z0), z1: Math.min(a.z1, b.z1) }
  return r.x1 - r.x0 > 0.01 && r.z1 - r.z0 > 0.01 ? r : null
}

/** Prostor koji zauzme otvoren element: ladica je pravougaonik, a vrata četvrtina kruga oko šarke. */
export type Zona = { gdje: Gdje; niz: Niz; o: Okvir; u: (x: number, z: number) => boolean }
export function zone(k: Kuhinja): Zona[] {
  const r: Zona[] = []
  for (const n of k.nizovi) {
    const e = polozaji(n, n.donji)
    const ugaoL = n.donji[0]?.vrsta === 'ugaoni' || (n.mjesto !== 0 && n.mjesto !== 2 && n.pocetak === 90)
    const ugaoD = n.donji.length > 1 && n.donji[n.donji.length - 1]?.vrsta === 'ugaoni'
    for (const p of e) {
      const gdje = { mjesto: n.mjesto, i: p.i }
      const pravo = (dub: number) =>
        r.push({ gdje, niz: n, o: okvir(k, n, p.od, p.do, DUBINA, DUBINA + dub), u: () => true })
      const krilo = (a: number, b: number, sarkaNaKraju: boolean) => {
        const h = sarkaNaKraju ? b : a
        const w = b - a
        r.push({
          gdje,
          niz: n,
          o: okvir(k, n, a, b, DUBINA, DUBINA + w),
          u: (x, z) => {
            const [u, v] = izSobe(k, n, x, z)
            return (u - h) ** 2 + (v - DUBINA) ** 2 <= w * w
          },
        })
      }
      if (IZVLACE_SE.has(p.vrsta) || jePloca(p.vrsta) || p.vrsta === 'rerna') pravo(LADICA)
      else if (p.vrsta === 'masina') pravo(MASINA)
      if (SA_VRATIMA.has(p.vrsta)) {
        if (p.sirina > JEDNO_KRILO) {
          krilo(p.od, p.od + p.sirina / 2, false)
          krilo(p.od + p.sirina / 2, p.do, true)
        } else {
          // šarka je na strani dalje od ugla; bez ugla je na bližem kraju niza
          const sredina = (p.od + p.do) / 2 - n.pocetak
          const uzKraj = sredina > n.duzina / 2
          krilo(p.od, p.do, ugaoL && ugaoD ? !uzKraj : ugaoL ? true : ugaoD ? false : uzKraj)
        }
      }
    }
  }
  return r
}
const KORAK = 2.5
const dodiruju = (a: Zona, b: Zona) => {
  const p = presjek(a.o, b.o)
  if (!p) return false
  for (let x = p.x0 + 0.02; x < p.x1; x += KORAK)
    for (let z = p.z0 + 0.02; z < p.z1; z += KORAK) if (a.u(x, z) && b.u(x, z)) return true
  return false
}
const dodirujeTijelo = (a: Zona, t: Okvir) => {
  const p = presjek(a.o, t)
  if (!p) return false
  for (let x = p.x0 + 0.02; x < p.x1; x += KORAK)
    for (let z = p.z0 + 0.02; z < p.z1; z += KORAK) if (a.u(x, z)) return true
  return false
}

/** Prolazi između redova koji gledaju jedan u drugi. */
export function prolazi(k: Kuhinja): { a: Mjesto; b: Mjesto; ima: number }[] {
  const n = (m: Mjesto) => k.nizovi.find((x) => x.mjesto === m)
  const r: { a: Mjesto; b: Mjesto; ima: number }[] = []
  const par = (a: Mjesto, b: Mjesto, ima: number) => {
    const [p, q] = [n(a), n(b)]
    if (p && q && preklapa(p.pocetak, p.pocetak + p.duzina, q.pocetak, q.pocetak + q.duzina)) r.push({ a, b, ima })
  }
  const o = n('ostrvo')
  if (o) {
    par(0, 'ostrvo', (o.odmak ?? 0) - DUBINA)
    par('ostrvo', 2, k.prostor.dubina - (o.odmak ?? 0) - DUBINA_OSTRVA - DUBINA)
  } else par(0, 2, k.prostor.dubina - 2 * DUBINA)
  par(3, 1, k.prostor.sirina - 2 * DUBINA)
  return r
}

const isto = (a: Mjesto, b: Mjesto, x: { a: Mjesto; b: Mjesto }) => (x.a === a && x.b === b) || (x.a === b && x.b === a)
const zaklanjaDonje = (o: Otvor) => o.vrsta === 'vrata' || o.parapet < VISINA_PLOCE

export function provjeri(k: Kuhinja): Upozorenje[] {
  const r: Upozorenje[] = []
  const uski = prolazi(k).filter((p) => p.ima < PROLAZ)
  for (const p of uski)
    r.push({
      pravilo: 'prolaz',
      elementi: [
        { mjesto: p.b, i: 0 },
        { mjesto: p.a, i: 0 },
      ],
      ima: p.ima,
      treba: PROLAZ,
    })

  // sudari se traže samo između različitih nizova: u istom nizu fronte se otvaraju jedna pored druge
  if (k.nizovi.length > 1) {
    const Z = zone(k)
    const tijela = k.nizovi.flatMap((n) =>
      polozaji(n, n.donji)
        .filter((e) => e.vrsta !== 'praznina')
        .map((e) => ({
          n,
          gdje: { mjesto: n.mjesto, i: e.i } as Gdje,
          o: okvir(
            k,
            n,
            e.od,
            e.do,
            n.mjesto === 'ostrvo' ? DUBINA - DUBINA_OSTRVA : 0,
            DUBINA + (e.vrsta === 'rerna' || e.vrsta === 'ploca-rerna' ? RUCICA_RERNE : 0),
          ),
        })),
    )
    const vidjeno = new Set<string>()
    const sudar = (a: Gdje, b: Gdje) => {
      const kljuc = [`${a.mjesto}-${a.i}`, `${b.mjesto}-${b.i}`].sort().join('|')
      if (vidjeno.has(kljuc) || uski.some((p) => isto(a.mjesto, b.mjesto, p))) return
      vidjeno.add(kljuc)
      r.push({ pravilo: 'sudar', elementi: [a, b] })
    }
    for (const [i, a] of Z.entries()) {
      for (const t of tijela) if (t.n !== a.niz && dodirujeTijelo(a, t.o)) sudar(a.gdje, t.gdje)
      for (const b of Z.slice(i + 1)) if (b.niz !== a.niz && dodiruju(a, b)) sudar(a.gdje, b.gdje)
    }
  }

  for (const n of k.nizovi) {
    const e = polozaji(n, n.donji)
    const g = (p: P): Gdje => ({ mjesto: n.mjesto, i: p.i })
    const sudopere = e.filter((p) => p.vrsta === 'sudopera')
    const visoki = e.filter((p) => jeVisok(p.vrsta))
    for (const p of e.filter((p) => jePloca(p.vrsta))) {
      for (const s of sudopere) {
        const ima = p.od >= s.do ? p.od - s.do : s.od - p.do
        if (ima < RADNI_PROSTOR) r.push({ pravilo: 'radni-prostor', elementi: [g(p), g(s)], ima, treba: RADNI_PROSTOR })
      }
      const uz = visoki
        .map((v) => ({ v, ima: p.od >= v.do ? p.od - v.do : v.od - p.do }))
        .filter((x) => x.ima < PLOCA_OD_ZIDA)
      for (const { v, ima } of uz) r.push({ pravilo: 'ploca-uz', elementi: [g(p), g(v)], ima, treba: PLOCA_OD_ZIDA })
      if (n.mjesto !== 'ostrvo' && !uz.length) {
        const ima = Math.min(p.od, duzinaZida(k.prostor, n.mjesto) - p.do)
        if (ima < PLOCA_OD_ZIDA) r.push({ pravilo: 'ploca-uz', elementi: [g(p)], ima, treba: PLOCA_OD_ZIDA })
      }
    }
    for (const p of e.filter((p) => p.vrsta === 'masina'))
      if (e[p.i - 1]?.vrsta !== 'sudopera' && e[p.i + 1]?.vrsta !== 'sudopera')
        r.push({ pravilo: 'masina', elementi: [g(p)] })

    for (const p of e) {
      const d = DOZVOLJENE[p.vrsta]
      if ((d && !d.includes(p.sirina)) || (p.vrsta === 'popuna' && (p.sirina < 1 || p.sirina > POPUNA_DO)))
        r.push({ pravilo: 'sirina', elementi: [g(p)], ima: p.sirina })
    }
    if (zbir(n.donji) !== n.duzina)
      r.push({ pravilo: 'sirina', elementi: [{ mjesto: n.mjesto, i: 0 }], ima: zbir(n.donji), treba: n.duzina })

    if (n.mjesto === 'ostrvo') continue
    const gore = polozaji(n, n.gornji)
    for (const p of gore)
      if (DOZVOLJENE_GORE[p.vrsta] && !DOZVOLJENE_GORE[p.vrsta]?.includes(p.sirina))
        r.push({ pravilo: 'sirina', elementi: [{ mjesto: n.mjesto, i: p.i, gore: true }], ima: p.sirina })
    for (const o of k.otvori.filter((o) => o.zid === n.mjesto)) {
      const preko = <E extends { od: number; do: number }>(p: E) => preklapa(p.od, p.do, o.od, o.od + o.sirina)
      for (const p of e.filter(preko))
        if (p.vrsta !== 'praznina' && (zaklanjaDonje(o) || jeVisok(p.vrsta)))
          r.push({ pravilo: 'otvor', elementi: [g(p)] })
      if (smetaVisecim(o))
        for (const p of gore.filter(preko))
          if (p.vrsta !== 'praznina') r.push({ pravilo: 'otvor', elementi: [{ mjesto: n.mjesto, i: p.i, gore: true }] })
    }
    // vrata i niski prozori na susjednom zidu: element ne smije stajati ispred njih
    for (const o of k.otvori.filter((o) => o.zid !== n.mjesto && zaklanjaDonje(o))) {
      const ispred = okvir(k, { ...n, mjesto: o.zid }, o.od, o.od + o.sirina, 0, 1)
      for (const p of e)
        if (p.vrsta !== 'praznina' && presjek(okvir(k, n, p.od, p.do, 0, DUBINA), ispred))
          r.push({ pravilo: 'otvor', elementi: [g(p)] })
    }
  }
  return r
}
