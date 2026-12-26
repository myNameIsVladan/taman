// Koje stranice postoje. Meni i podnožje ne vode na stranicu koja još nije napravljena.
import { type Jezik, put } from '../tekst/index.ts'

const fajlovi = Object.keys(import.meta.glob('../pages/**/*.astro'))
const postoji = (s: string) => fajlovi.some((f) => f.endsWith(`/${s}.astro`) || f.endsWith(`/${s}/index.astro`))

export const veza = (j: Jezik, s: string): string | null => (postoji(s) ? put(j, s) : null)
