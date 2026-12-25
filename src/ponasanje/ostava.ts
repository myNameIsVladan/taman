// Čuvanje u uređaju; kad je isključeno, sajt radi bez njega.
import type { Ostava } from '../kuhinja/istorija.ts'

export const ostava = (koja: 'localStorage' | 'sessionStorage' = 'localStorage'): Ostava | null => {
  try {
    return window[koja]
  } catch {
    return null
  }
}
export const smanjeno = () => matchMedia('(prefers-reduced-motion: reduce)').matches
