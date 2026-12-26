// Sličica jednog elementa za „Zamijeni“ i „Dodaj“: isti front kao na nacrtu, a kod mehanizama i ono po čemu se prepoznaju.
import { LIN, okviri, PLOCA_V, vrhKuhinje } from '../3d/prostor.ts'
import { jeVisok, type Kuhinja, type VrstaDonjeg, type VrstaGornjeg } from '../kuhinja/model.ts'
import { oznaka } from './svg.ts'
import { lica, type Mjerilo } from './zid.ts'

const STRANA = 60
const SIRINA: Record<string, number> = { flase: 20, otpad: 45, police: 45, izvlacna: 45, metle: 50, popuna: 8 }
/** Crteži unutra, u metrima od lijevog donjeg ugla elementa. */
const UNUTRA: Partial<Record<string, string[]>> = {
  flase: ['M.06 .2v.2l.02 .06v.08h.03v-.08l.02 -.06v-.2z', 'M.06 .62h.08'],
  otpad: ['M.06 .2l-.01 .34h.15l-.01 -.34z', 'M.26 .2l-.01 .34h.15l-.01 -.34z'],
  izvlacna: ['M.07 .3h.31M.07 .65h.31M.07 1.05h.31M.07 1.45h.31M.07 1.85h.31'],
  metle: ['M.18 1.7v-1.2l-.07 -.3h.14l-.07 .3', 'M.36 .3h.05v.5h-.05z'],
}
export function slicica(k: Kuhinja, vrsta: VrstaDonjeg | VrstaGornjeg, gore: boolean): string {
  const sirina = SIRINA[vrsta] ?? 60
  const e = { vrsta, sirina }
  const mala = {
    ...k,
    otvori: [],
    nizovi: [
      {
        mjesto: 0,
        pocetak: 0,
        duzina: sirina,
        donji: gore ? [{ vrsta: 'praznina', sirina }] : [e],
        gornji: gore ? [e] : [{ vrsta: 'praznina', sirina }],
      },
    ],
  } as Kuhinja
  const okv = okviri(mala)[0]
  if (!okv) return ''
  const vrh = vrhKuhinje(k.prostor.visina)
  const [y0, y1] = gore ? [LIN, vrh] : [0, jeVisok(vrsta) ? vrh : PLOCA_V + 0.02]
  const m = (STRANA - 4) / Math.max(y1 - y0, sirina / 100)
  const x0 = (STRANA - (sirina / 100) * m) / 2
  const T: Mjerilo = { x: (u) => x0 + u * m, y: (v) => STRANA - 2 - (v - y0) * m, m }
  const unutra = (UNUTRA[vrsta] ?? []).map((d) => {
    return oznaka('path', {
      d,
      class: 'unutra',
      transform: `translate(${x0},${T.y(0)}) scale(${m},${-m})`,
    })
  })
  return `<svg viewBox="0 0 ${STRANA} ${STRANA}" aria-hidden="true">${lica(mala, okv, T)}${unutra.join('')}</svg>`
}
