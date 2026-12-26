// Provjera cijelog podešavanja firme. Pokreće se prije builda; nepotpuno podešavanje ga prekida (FR-102).
import type { z } from 'zod'
import { kontrast } from './boja.ts'
import { cjenovnik } from './cjenovnik.ts'
import { firma } from './firma.ts'
import { materijali } from './materijali.ts'
import {
  type Cjenovnik,
  type Firma,
  type Materijal,
  type Oprema,
  oblikCjenovnika,
  oblikFirme,
  oblikMaterijala,
  oblikOpreme,
} from './oblik.ts'
import { oprema } from './uredjaji.ts'

export type Podesavanje = { firma: Firma; materijali: Materijal[]; oprema: Oprema; cjenovnik: Cjenovnik }
export const podesavanje: Podesavanje = { firma, materijali, oprema, cjenovnik }

/** Pozadina stranice iz tokena; na njoj stoje linija i tekst u boji firme. */
const PAPIR = '#E9EDEB'
const ELEMENTI = [
  'ladice',
  'vrata',
  'sudopera',
  'masina',
  'ploca',
  'ploca-rerna',
  'ugaoni',
  'visoki',
  'viseci',
  'napa',
  'viseci-ugaoni',
  'ostrvo',
  'popuna',
  'flase',
  'otpad',
  'police',
  'ladica-vrata',
  'tri-ladice',
  'police-gore',
  'podizna',
]
const MEHANIZMI = ['flase', 'otpad', 'izvlacna', 'podizna']

/** Spisak svega što nedostaje ili nije ispravno, riječima. Prazan spisak znači da je podešavanje spremno. */
export function provjeri(p: Podesavanje): string[] {
  const lose: string[] = []
  const oblik = (ime: string, sema: z.ZodType, vrijednost: unknown) => {
    const r = sema.safeParse(vrijednost)
    if (!r.success)
      for (const i of r.error.issues) lose.push(`${ime} › ${i.path.join('.') || 'cijeli fajl'}: ${i.message}`)
  }
  oblik('firma.ts', oblikFirme, p.firma)
  oblik('materijali.ts', oblikMaterijala, p.materijali)
  oblik('uredjaji.ts', oblikOpreme, p.oprema)
  oblik('cjenovnik.ts', oblikCjenovnika, p.cjenovnik)
  if (lose.length) return lose

  const c = p.cjenovnik
  const cijena = (grupa: string, spisak: Record<string, unknown>, id: string, ime: string) => {
    if (!Object.hasOwn(spisak, id)) lose.push(`cjenovnik.ts › ${grupa}: nedostaje cijena za „${ime}“ (${id})`)
  }
  const dupli = (ime: string, ids: string[]) => {
    for (const x of new Set(ids.filter((x, i) => ids.indexOf(x) !== i)))
      lose.push(`${ime}: oznaka „${x}“ postoji dva puta`)
  }
  dupli(
    'materijali.ts',
    p.materijali.map((m) => m.id),
  )
  for (const g of ['boja', 'ploca', 'obloga', 'pod', 'zid'] as const)
    if (!p.materijali.some((m) => m.grupa === g && m.uPonudi))
      lose.push(`materijali.ts: grupa „${g}“ nema nijednu stavku u ponudi`)
  for (const m of p.materijali.filter((m) => m.uPonudi))
    if (m.grupa === 'boja' || m.grupa === 'ploca' || m.grupa === 'obloga') cijena(m.grupa, c[m.grupa], m.id, m.ime.me)
  for (const g of ['front', 'rucka', 'sudopera', 'slavina'] as const) {
    dupli(
      `uredjaji.ts › ${g}`,
      p.oprema[g].map((x) => x.id),
    )
    if (!p.oprema[g].some((x) => x.uPonudi)) lose.push(`uredjaji.ts › ${g}: nema nijedne stavke u ponudi`)
    for (const x of p.oprema[g].filter((x) => x.uPonudi)) cijena(g, c[g], x.id, x.ime.me)
  }
  for (const e of ELEMENTI) cijena('elementi', c.elementi, e, e)
  for (const e of MEHANIZMI) cijena('mehanizam', c.mehanizam, e, e)
  for (const k of p.oprema.klase)
    for (const u of p.oprema.uredjaji)
      cijena(`uredjaji.${k.id}`, c.uredjaji[k.id] ?? {}, u.id, `${u.ime.me}, ${k.ime.me.toLowerCase()} klasa`)

  const k = kontrast(p.firma.bojaLinije, PAPIR)
  if (k < 4.5)
    lose.push(
      `firma.ts › bojaLinije: kontrast prema papiru je ${k.toFixed(1).replace('.', ',')}, a treba najmanje 4,5. Uzmite tamniju boju.`,
    )
  return lose
}
