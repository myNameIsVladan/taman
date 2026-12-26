// Oblik podešavanja firme. Sve što se mijenja za novu firmu prolazi kroz ovu provjeru prije builda (FR-100, FR-102).
import { z } from 'zod'

const tekst = z.string().trim().min(1, 'prazan tekst')
export const dvojezicno = z.object({ me: tekst, en: tekst })
const cijena = z.number().nonnegative()
const pozitivna = z.number().positive('cijena mora biti veća od nule')
const id = z.string().regex(/^[a-z0-9-]+$/, 'oznaka: mala slova, brojevi i crtica')

export const oblikFirme = z.object({
  ime: tekst,
  /** Putanja do SVG-a u public/, ili null: tada se ispisuje ime. */
  logo: z.string().startsWith('/').endsWith('.svg').nullable(),
  /** Jedina jaka boja: linija, mjere i glavno dugme. */
  bojaLinije: z.string().regex(/^#[0-9a-f]{6}$/i, 'boja u obliku #2B50C8'),
  kontakt: z.object({ telefon: tekst, mejl: z.email(), adresa: tekst }),
  /** Uz izmišljenu firmu piše da su kuhinje i cijene primjeri. */
  ogledna: z.boolean(),
})

const materijal = z.object({
  id,
  ime: dvojezicno,
  grupa: z.enum(['boja', 'ploca', 'obloga', 'pod', 'zid']),
  vrsta: dvojezicno,
  nivo: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  opis: dvojezicno,
  uPonudi: z.boolean(),
})
export const oblikMaterijala = z.array(materijal)

const izbor = z.object({ id, ime: dvojezicno, uPonudi: z.boolean() })
export const oblikOpreme = z.object({
  front: z.array(izbor),
  rucka: z.array(izbor),
  sudopera: z.array(izbor),
  slavina: z.array(izbor),
  uredjaji: z.array(
    z.object({ id, ime: dvojezicno, sirina: z.number().int().positive(), visina: z.number().positive() }),
  ),
  klase: z.array(z.object({ id, ime: dvojezicno })).length(3, 'tačno tri klase uređaja'),
})

const poElementu = z.object({ osnova: cijena, poMetru: cijena })
export const oblikCjenovnika = z.object({
  /** Cijena elementa sa najpovoljnijim frontom: osnova + širina u metrima × poMetru. */
  elementi: z.record(z.string(), poElementu),
  /** Množilac cijene elementa po boji i po obliku fronta. */
  boja: z.record(z.string(), pozitivna),
  front: z.record(z.string(), pozitivna),
  /** Po dužnom metru. */
  ploca: z.record(z.string(), pozitivna),
  obloga: z.record(z.string(), cijena),
  rucka: z.record(z.string(), cijena),
  /** Po komadu. */
  ladica: pozitivna,
  /** Izvlačni i podizni mehanizmi, po komadu i vrsti elementa. */
  mehanizam: z.record(z.string(), pozitivna),
  sudopera: z.record(z.string(), cijena),
  slavina: z.record(z.string(), cijena),
  led: cijena,
  /** Udio montaže u zbiru ostalih stavki. */
  montaza: z.number().min(0).max(1),
  /** Raspon cijene: 0,1 je 10% ispod i iznad. */
  raspon: z.number().positive().max(0.5),
  uredjaji: z.record(z.string(), z.record(z.string(), pozitivna)),
})

export type Firma = z.infer<typeof oblikFirme>
export type Materijal = z.infer<typeof materijal>
export type Oprema = z.infer<typeof oblikOpreme>
export type Cjenovnik = z.infer<typeof oblikCjenovnika>
