// Kuhinja opisana riječima: gotov tekst za kupčev AI alat (FR-084) i osnova našeg zahtjeva za sliku.
import type { Kuhinja } from '../kuhinja/model.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni, recenice, slijeva } from '../tekst/recenice.ts'
import { imeIzbora } from './sadrzaj.ts'

/** Zid koji se prvi gleda: onaj uz koji je kuhinja najduža. */
const glavni = (k: Kuhinja) =>
  k.nizovi.filter((n) => n.mjesto !== 'ostrvo').sort((a, b) => b.duzina - a.duzina)[0] ?? k.nizovi[0]

export function zahtjevZaSliku(k: Kuhinja, j: Jezik): string {
  const t = tekst(j)
  const r = recenice(j)
  const n = glavni(k)
  const ime = (f: Parameters<typeof imeIzbora>[1]) => r.malo(imeIzbora(j, f, k.izbor[f]))
  const elementi = (n ? slijeva(k, n.mjesto) : [])
    .filter((e) => e.vrsta !== 'popuna' && e.vrsta !== 'praznina')
    .map((e) => `${r.malo(r.element(e.vrsta))} ${e.sirina} cm`)
  const oblik = t.oblici[k.oblik]
  return popuni(t.foto.zahtjev, {
    oblik: oblik.length === 1 ? oblik : r.malo(oblik),
    duzina: brojevi(j).metar(n?.duzina ?? 0),
    boja: ime('boja'),
    front: ime('front'),
    bojaGore: ime('bojaGore'),
    rucka: ime('rucka'),
    ploca: ime('ploca'),
    obloga: ime('obloga'),
    led: k.izbor.led ? t.foto.saLed : t.foto.bezLed,
    elementi: elementi.join(', '),
  })
}
