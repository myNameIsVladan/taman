// Koje stranice postoje. Meni i podnožje ne vode na stranicu koja još nije napravljena.
import { type Jezik, put } from '../tekst/index.ts'

const fajlovi = Object.keys(import.meta.glob('../pages/**/*.astro'))
const postoji = (s: string) => fajlovi.some((f) => f.endsWith(`/${s}.astro`) || f.endsWith(`/${s}/index.astro`))
/** Dok stranice nema, isti sadržaj se vidi na početnoj. */
const naPocetnoj: Record<string, string> = { kuhinje: '#kuhinje', 'kako-radimo': '#kako' }

export const veza = (j: Jezik, s: string): string | null =>
  postoji(s) ? put(j, s) : naPocetnoj[s] ? put(j) + naPocetnoj[s] : null
