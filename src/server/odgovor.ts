// Zajedničko za AI rute: isti sajt, bez čuvanja, i greške koje kupac razumije (ugovori/ai.md).
import type { Jezik } from '../tekst/index.ts'
import { Neuspjeh } from './openai.ts'

export type Greska =
  | 'zahtjev'
  | 'bez_saglasnosti'
  | 'losa_slika'
  | 'nije_soba'
  | 'nije_kuhinja'
  | 'odbijeno'
  | 'dnevni_limit'
  | 'mjesecni_limit'
  | 'ai_nedostupan'
const STATUS: Record<Greska, number> = {
  zahtjev: 400,
  bez_saglasnosti: 400,
  losa_slika: 422,
  nije_soba: 422,
  nije_kuhinja: 422,
  odbijeno: 422,
  dnevni_limit: 429,
  mjesecni_limit: 503,
  ai_nedostupan: 503,
}
export const json = (tijelo: object, status = 200) =>
  new Response(JSON.stringify(tijelo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
export const greska = (g: Greska, kada?: string) => json({ greska: g, ...(kada ? { kada } : {}) }, STATUS[g])

export const jeJezik = (x: unknown): x is Jezik => x === 'me' || x === 'en'
/** Zahtjev mora doći sa samog sajta. */
export function saSajta(z: Request): boolean {
  try {
    return new URL(z.headers.get('origin') ?? '').host === z.headers.get('host')
  } catch {
    return false
  }
}
/** Tijelo do zadate veličine; null kad je veće ili ga nema. */
export async function tijelo(z: Request, najvise: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!z.body || Number(z.headers.get('content-length') ?? 0) > najvise) return null
  const komadi: Uint8Array[] = []
  let n = 0
  for await (const k of z.body as unknown as AsyncIterable<Uint8Array>) {
    n += k.length
    if (n > najvise) return null
    komadi.push(k)
  }
  return new Uint8Array(Buffer.concat(komadi))
}
/** U dnevnik ide samo vrsta greške, nikad sadržaj koji je kupac poslao. */
export function zapisiGresku(gdje: string, e: unknown) {
  console.error(`[${gdje}]`, e instanceof Neuspjeh ? `${e.razlog}: ${e.message}` : (e as Error).name)
}
