// Kuhinja: jedini zapis iz kog se računaju slika, nacrt, cijena, spisak i link. Mjere su cijeli centimetri.

export const OBLICI = ['zid', 'L', 'U', 'paralelna', 'ostrvo'] as const
export type Oblik = (typeof OBLICI)[number]
/** 0 je zid kuhinje, 1 desni, 2 naspram, 3 lijevi. Na 0 i 2 mjeri se slijeva, na 1 i 3 od zida kuhinje. */
export type Zid = 0 | 1 | 2 | 3
export type Mjesto = Zid | 'ostrvo'

export const DONJI = [
  'ladice',
  'vrata',
  'sudopera',
  'masina',
  'ploca',
  'ploca-rerna',
  'frizider',
  'rerna',
  'ostava',
  'ugaoni',
  'popuna',
  'praznina',
] as const
export const GORNJI = ['viseci', 'napa', 'ugaoni', 'popuna', 'praznina'] as const
export type VrstaDonjeg = (typeof DONJI)[number]
export type VrstaGornjeg = (typeof GORNJI)[number]
export type Element<V extends string = VrstaDonjeg | VrstaGornjeg> = { vrsta: V; sirina: number }
export type Donji = Element<VrstaDonjeg>
export type Gornji = Element<VrstaGornjeg>

export type Prostor = { sirina: number; dubina: number; visina: number }
export type Otvor = { vrsta: 'vrata' | 'prozor'; zid: Zid; od: number; sirina: number; parapet: number; visina: number }
export type Tacka = { zid: Zid; od: number }
/** odmak: samo ostrvo, od zida kuhinje do bliže ivice. */
export type Niz = {
  mjesto: Mjesto
  pocetak: number
  duzina: number
  odmak?: number
  donji: Donji[]
  gornji: Gornji[]
}

export const AMBIJENTI = ['jutro', 'sjever', 'grad'] as const
export type Izbor = {
  front: string
  boja: string
  bojaGore: string
  rucka: string
  ploca: string
  obloga: string
  sudopera: string
  slavina: string
  pod: string
  zid: string
  led: boolean
  ambijent: (typeof AMBIJENTI)[number]
}
export const UREDJAJI = ['frizider', 'rerna', 'ploca', 'napa', 'masina'] as const
export type Uredjaj = (typeof UREDJAJI)[number]
export const KLASE = ['osnovna', 'srednja', 'visoka'] as const
export type Uredjaji = { klasa: (typeof KLASE)[number]; vrste: Uredjaj[]; uCijeni: boolean }

export type Kuhinja = {
  oblik: Oblik
  prostor: Prostor
  otvori: Otvor[]
  voda: Tacka
  struja: Tacka
  nizovi: Niz[]
  izbor: Izbor
  uredjaji: Uredjaji
  polazna: string | null
}

// ---------- stalne mjere ----------
export const SIRINE = [30, 40, 45, 50, 60, 80, 90] as const
export const DUBINA = 60
export const DUBINA_GORNJIH = 37
export const DUBINA_OSTRVA = 95
export const UGAO = 90
/** Donja i gornja ivica visećih; radna ploča je na 92. */
export const VISECI = { od: 145, do: 243 }
export const VISINA_PLOCE = 92
export const GRANICE = { sirina: [150, 600], dubina: [150, 800], visina: [230, 300] } as const

const fino = [30, 40, 45, 50, 60, 80, 90]
export const DOZVOLJENE: Record<VrstaDonjeg, readonly number[] | null> = {
  ladice: fino,
  vrata: fino,
  sudopera: [60, 80, 90],
  masina: [45, 60],
  ploca: [60, 80, 90],
  'ploca-rerna': [60, 80, 90],
  frizider: [60],
  rerna: [60],
  ostava: [60],
  ugaoni: [UGAO],
  popuna: null,
  praznina: null,
}
export const POPUNA_DO = 29

export const jeVisok = (v: string) => v === 'frizider' || v === 'rerna' || v === 'ostava'
export const jePloca = (v: string) => v === 'ploca' || v === 'ploca-rerna'
export const duzinaZida = (p: Prostor, z: Zid) => (z === 0 || z === 2 ? p.sirina : p.dubina)
export const zbir = (e: readonly { sirina: number }[]) => e.reduce((s, x) => s + x.sirina, 0)

/** Elementi sa položajem duž zida (od početka zida, ne niza). */
export const polozaji = <E extends { sirina: number }>(niz: { pocetak: number }, e: readonly E[]) => {
  let x = niz.pocetak
  return e.map((el, i) => {
    const r = { ...el, i, od: x, do: x + el.sirina }
    x += el.sirina
    return r
  })
}
export const preklapa = (a: number, b: number, c: number, d: number) => a < d && c < b
