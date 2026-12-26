// Kratak vodič pri prvom otvaranju. Ništa ne pokriva i ništa ne blokira: korak prođe i kad kupac sam uradi ono što piše.
import { ostava } from '../ponasanje/ostava.ts'
import { popuni } from '../tekst/recenice.ts'
import { nadji } from './dom.ts'

const KLJUC = 'vodic'
export type Vodic = { uradjeno(korak: number): void; pokreni(): void }

export function vodic(koraci: string[], T: { korak: string; dalje: string; gotovo: string }): Vodic {
  const okvir = nadji('#vodic')
  const tekst = nadji('[data-v-tekst]', okvir)
  const dalje = nadji('[data-v-dalje]', okvir)
  const preskoci = nadji('[data-v-preskoci]', okvir)
  const spremiste = ostava()
  let sada = -1
  const vec = new Set<number>()
  const idi = (n: number) => {
    // ono što je kupac već uradio ne objašnjava se
    while (vec.has(n)) n++
    sada = n < koraci.length ? n : -1
    okvir.hidden = sada < 0
    if (sada < 0) {
      try {
        spremiste?.setItem(KLJUC, '1')
      } catch {} // bez čuvanja se vodič pokaže i sljedeći put
      return
    }
    nadji('[data-v-broj]', okvir).textContent = popuni(T.korak, { i: sada + 1, n: koraci.length })
    tekst.textContent = koraci[sada] ?? ''
    preskoci.hidden = sada === koraci.length - 1
    dalje.textContent = preskoci.hidden ? T.gotovo : T.dalje
  }
  dalje.addEventListener('click', () => idi(sada + 1))
  preskoci.addEventListener('click', () => idi(koraci.length))
  let vidio = false
  try {
    vidio = spremiste?.getItem(KLJUC) === '1'
  } catch {}
  if (!vidio) idi(0)
  return {
    uradjeno: (korak) => {
      vec.add(korak)
      if (korak === sada) idi(sada + 1)
    },
    pokreni: () => {
      vec.clear()
      idi(0)
    },
  }
}
