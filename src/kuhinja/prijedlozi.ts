// Dva prijedloga iz istih mjera: povoljniji i onaj sa više ladica (FR-035, FR-036). Bez AI-ja.
import { cjenovnik } from '../firma/cjenovnik.ts'
import { type Cijena, cijena, ponuda } from './cijena.ts'
import type { Kuhinja } from './model.ts'
import { type Promjena, type Razlog, slozi, type Zahtjev } from './raspored/oblici.ts'

export type Prijedlog = { vrsta: 'povoljniji' | 'ladice'; kuhinja: Kuhinja; cijena: Cijena; promjene: Promjena[] }

const najpovoljnije = (p: 'boja' | 'front' | 'ploca' | 'obloga' | 'rucka' | 'sudopera' | 'slavina') =>
  ponuda(p).reduce((a, b) => ((cjenovnik[p][b] ?? 0) < (cjenovnik[p][a] ?? 0) ? b : a))

const ladica = (k: Kuhinja) => k.nizovi.flatMap((n) => n.donji).filter((e) => e.vrsta === 'ladice').length

export function prijedlozi(z: Omit<Zahtjev, 'nacin'>): Prijedlog[] | { razlog: Razlog } {
  const boja = najpovoljnije('boja')
  const povoljno = {
    ...z.izbor,
    boja,
    bojaGore: boja,
    front: najpovoljnije('front'),
    ploca: najpovoljnije('ploca'),
    obloga: najpovoljnije('obloga'),
    rucka: najpovoljnije('rucka'),
    sudopera: najpovoljnije('sudopera'),
    slavina: najpovoljnije('slavina'),
    led: false,
  }
  const r: Prijedlog[] = []
  for (const [vrsta, zahtjev] of [
    ['povoljniji', { ...z, izbor: povoljno, nacin: 'povoljno' }],
    ['ladice', { ...z, nacin: 'ladice' }],
  ] as [Prijedlog['vrsta'], Zahtjev][]) {
    const s = slozi(zahtjev)
    if ('razlog' in s) return { razlog: s.razlog }
    // u tijesnoj kuhinji raspored za povoljniju zna da ima više ladica; tada oba dijele taj raspored
    const prvi = r[0]
    if (prvi && ladica(prvi.kuhinja) > ladica(s.kuhinja)) {
      s.kuhinja = { ...prvi.kuhinja, izbor: z.izbor }
      s.promjene = prvi.promjene
    }
    r.push({ vrsta, kuhinja: s.kuhinja, cijena: cijena(s.kuhinja), promjene: s.promjene })
  }
  return r
}
