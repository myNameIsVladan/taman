// Zajedničko za AI ekrane: koliko je ostalo i kada ponovo.
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni } from '../tekst/recenice.ts'

export type StanjeAi = {
  slike: number
  poruke: number
  citanja: number
  ukljuceno: boolean
  mjesecni?: boolean
  kada?: string
}
export async function stanjeAi(): Promise<StanjeAi> {
  try {
    const r = await fetch('/api/stanje')
    if (r.ok) return await r.json()
  } catch {
    // bez servera AI je kao isključen, a ostatak sajta radi
  }
  return { slike: 0, poruke: 0, citanja: 0, ukljuceno: false }
}
/** „sutra“ ili „od 1. 1. 2027“ */
export function kada(j: Jezik, iso: string | undefined): string {
  const T = tekst(j).foto
  const sati = iso ? (Date.parse(`${iso}T00:00:00`) - Date.now()) / 3.6e6 : 0
  return iso && sati > 24 ? popuni(T.od, { dan: brojevi(j).datum(iso) }) : T.sutra
}
