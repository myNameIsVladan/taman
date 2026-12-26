// Koja se kuhinja otvara: iz linka, zapamćena u uređaju, ili ogledna. Isto na svim stranicama koje je prikazuju.
import { kuhinje } from '../firma/kuhinje/index.ts'
import { procitaj, zapisi } from '../kuhinja/link.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { type Jezik, put, tekst } from '../tekst/index.ts'
import { popuni, recenice } from '../tekst/recenice.ts'

export const polazna = (id: string | null) => kuhinje.find((k) => k.id === id)?.kuhinja
export const ogledna = polazna('orah') as Kuhinja

/** Zapis iz adrese, pod #k= ili #d= (ugovori/link.md). */
export function izLinka(
  j: Jezik,
  kljuc: 'k' | 'd' = 'k',
  adresa = location.hash,
): { k?: Kuhinja; poruka: string } | null {
  const i = adresa.indexOf('#')
  const z = new URLSearchParams(i < 0 ? '' : adresa.slice(i + 1)).get(kljuc)
  if (!z) return null
  const t = tekst(j)
  const p = procitaj(z)
  if ('greska' in p) return { poruka: t.konf[p.greska] }
  const sta = p.zamjene.map((f) => recenice(j).malo(t.polja[f])).join(', ')
  return { k: p.kuhinja, poruka: sta ? popuni(t.konf.zamjena, { sta }) : '' }
}
export const adresa = (j: Jezik, stranica: string, k: Kuhinja) => `${put(j, stranica)}#k=${zapisi(k)}`

export async function kopiraj(sta: string, uspjeh: () => void, rucno: () => void) {
  try {
    await navigator.clipboard.writeText(sta)
    uspjeh()
  } catch {
    rucno() // bez https-a pregledač ne da kopiranje
  }
}
