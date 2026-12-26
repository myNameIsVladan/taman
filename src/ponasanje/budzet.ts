// Budžet koji je kupac upisao ostaje samo u njegovom uređaju, i isti je na početnoj i u konfiguratoru.
import { ostava } from './ostava.ts'

const KLJUC = 'budzet'
export const NAJMANJI = 300
export const procitajBudzet = (): number | null => {
  try {
    const x = Number(ostava()?.getItem(KLJUC))
    return x >= NAJMANJI && x < 1e6 ? Math.round(x) : null
  } catch {
    return null
  }
}
export const upisiBudzet = (x: number | null) => {
  try {
    ostava()?.setItem(KLJUC, x === null ? '' : String(x))
  } catch {} // bez čuvanja važi dok je strana otvorena
}
