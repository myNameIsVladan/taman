// Cijena po istom cjenovniku na ekranu, u PDF-u, u poređenju i kod savjetnika (FR-092).
import { cjenovnik as c } from '../firma/cjenovnik.ts'
import { materijali } from '../firma/materijali.ts'
import { oprema } from '../firma/uredjaji.ts'
import { DUBINA, DUBINA_OSTRVA, type Izbor, jeVisok, type Kuhinja, UGAO } from './model.ts'
import { ugradjeni } from './raspored/oblici.ts'

export type Stavka = { kod: 'elementi' | 'ploca' | 'oprema' | 'montaza'; iznos: number }
export type Cijena = {
  stavke: Stavka[]
  bezUredjaja: number
  /** Cijena uređaja, i kad nisu u zbiru. */
  uredjaji: number
  ukupno: number
  od: number
  do: number
}
export const na50 = (x: number) => Math.round(x / 50) * 50
const iz = (spisak: Record<string, number>, id: string) => spisak[id] ?? 0
const LADICA: Record<string, number> = { ladice: 2, 'tri-ladice': 3, 'ladica-vrata': 1 }

export function cijena(k: Kuhinja): Cijena {
  const i = k.izbor
  // staklo ide samo na viseće; donji su tada ravni
  const dolje = iz(c.boja, i.boja) * iz(c.front, i.front === 'staklo' ? 'ravni' : i.front)
  const gore = iz(c.boja, i.bojaGore) * iz(c.front, i.front)
  let elementi = 0
  let ladica = 0
  let mehanizam = 0
  let ploca = 0
  let obloga = 0
  let rucka = 0
  let sudopera = false
  const element = (vrsta: string, cm: number, mnozilac: number) => {
    const e = c.elementi[vrsta]
    if (e) elementi += (e.osnova + (e.poMetru * cm) / 100) * mnozilac
  }
  for (const n of k.nizovi) {
    const ostrvo = n.mjesto === 'ostrvo'
    for (const e of n.donji) {
      if (e.vrsta === 'praznina') continue
      const visok = jeVisok(e.vrsta)
      element(e.vrsta === 'popuna' ? 'popuna' : visok ? 'visoki' : ostrvo ? 'ostrvo' : e.vrsta, e.sirina, dolje)
      ladica += LADICA[e.vrsta] ?? 0
      mehanizam += iz(c.mehanizam, e.vrsta)
      if (e.vrsta === 'sudopera') sudopera = true
      if (e.vrsta !== 'popuna' && e.vrsta !== 'police') rucka += e.sirina / 100
      if (visok) continue
      const cm = e.vrsta === 'ugaoni' ? UGAO + UGAO - DUBINA : e.sirina
      ploca += ostrvo ? (cm / 100) * (DUBINA_OSTRVA / DUBINA) : cm / 100
      if (!ostrvo) obloga += cm / 100
    }
    for (const e of n.gornji)
      if (e.vrsta !== 'praznina') {
        element(e.vrsta === 'ugaoni' ? 'viseci-ugaoni' : e.vrsta, e.sirina, gore)
        mehanizam += iz(c.mehanizam, e.vrsta)
      }
  }
  const stavke: Stavka[] = [
    { kod: 'elementi', iznos: elementi },
    { kod: 'ploca', iznos: ploca * iz(c.ploca, i.ploca) },
    {
      kod: 'oprema',
      iznos:
        ladica * c.ladica +
        mehanizam +
        obloga * iz(c.obloga, i.obloga) +
        rucka * iz(c.rucka, i.rucka) +
        (sudopera ? iz(c.sudopera, i.sudopera) + iz(c.slavina, i.slavina) : 0) +
        (i.led ? c.led : 0),
    },
  ]
  stavke.push({ kod: 'montaza', iznos: stavke.reduce((s, x) => s + x.iznos, 0) * c.montaza })
  const bezUredjaja = stavke.reduce((s, x) => s + x.iznos, 0)
  const uredjaji = ugradjeni(k).reduce((s, u) => s + iz(c.uredjaji[k.uredjaji.klasa] ?? {}, u), 0)
  const ukupno = bezUredjaja + (k.uredjaji.uCijeni ? uredjaji : 0)
  return { stavke, bezUredjaja, uredjaji, ukupno, od: na50(ukupno * (1 - c.raspon)), do: na50(ukupno * (1 + c.raspon)) }
}

// ---------- ponuda ----------
type Polje = 'front' | 'boja' | 'bojaGore' | 'rucka' | 'ploca' | 'obloga' | 'sudopera' | 'slavina' | 'pod' | 'zid'
export const POLJA: Polje[] = [
  'front',
  'boja',
  'bojaGore',
  'rucka',
  'ploca',
  'obloga',
  'sudopera',
  'slavina',
  'pod',
  'zid',
]
/** Oznake koje su u ponudi za dato polje izbora. */
export const ponuda = (p: Polje): string[] =>
  p === 'front' || p === 'rucka' || p === 'sudopera' || p === 'slavina'
    ? oprema[p].filter((x) => x.uPonudi).map((x) => x.id)
    : materijali.filter((m) => m.uPonudi && m.grupa === (p === 'bojaGore' ? 'boja' : p)).map((m) => m.id)
export type { Polje }

export type Razlika = { polje: Polje | 'led'; na: string; iznos: number; kuhinja: Kuhinja }

/** Tri izbora koji najviše mijenjaju cijenu; za svaki najveća ušteda, ili najveća doplata kad uštede nema. */
export function razlike(k: Kuhinja): Razlika[] {
  const sada = cijena(k).ukupno
  const r: Razlika[] = []
  const najveca = (polje: Razlika['polje'], opcije: { na: string; izbor: Partial<Izbor> }[]) => {
    const sve = opcije.map(({ na, izbor }) => {
      const kuhinja = { ...k, izbor: { ...k.izbor, ...izbor } }
      return { polje, na, iznos: na50(cijena(kuhinja).ukupno - sada), kuhinja }
    })
    const usteda = sve.filter((x) => x.iznos < 0).sort((a, b) => a.iznos - b.iznos)[0]
    const doplata = sve.filter((x) => x.iznos > 0).sort((a, b) => b.iznos - a.iznos)[0]
    const x = usteda ?? doplata
    if (x) r.push(x)
  }
  for (const p of ['boja', 'front', 'ploca', 'obloga', 'rucka', 'sudopera', 'slavina'] as const)
    najveca(
      p,
      ponuda(p)
        .filter((na) => na !== k.izbor[p])
        .map((na) => ({ na, izbor: p === 'boja' ? { boja: na, bojaGore: na } : { [p]: na } })),
    )
  najveca('led', [{ na: k.izbor.led ? 'ne' : 'da', izbor: { led: !k.izbor.led } }])
  return r.sort((a, b) => Math.abs(b.iznos) - Math.abs(a.iznos)).slice(0, 3)
}
