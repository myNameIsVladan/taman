// Podešavanja servera. Ključ se čita tek pri pokretanju i nikad ne ulazi u build.
import { join } from 'node:path'
import { Limit } from './limit.ts'

try {
  process.loadEnvFile()
} catch {
  // na serveru promjenljive daje kontejner
}
const e = process.env
export const kljuc = e.OPENAI_API_KEY?.trim() || null
const dolara = Number(e.AI_MJESECNI_LIMIT_USD || 10)
export const limit = new Limit(join(e.PODACI_FOLDER || './podaci', 'ai.json'), Number.isFinite(dolara) ? dolara : 0)

/** Iza Caddy-ja prava adresa je posljednja u zaglavlju; ranije može da upiše sam posjetilac. */
export const adresaPosjetioca = (z: Request, adresa: () => string) =>
  (e.IZA_POSREDNIKA === '1' && z.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()) || adresa()
