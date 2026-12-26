import type { APIRoute } from 'astro'
import { z } from 'zod'
import { procitaj } from '../../kuhinja/link.ts'
import { greska, jeJezik, json, saSajta, tijelo, zapisiGresku } from '../../server/odgovor.ts'
import { adresaPosjetioca, kljuc, limit } from '../../server/okolina.ts'
import { NAJVISE, Neuspjeh } from '../../server/openai.ts'
import { savjet } from '../../server/savjetnik.ts'

export const prerender = false
const oblik = z.object({
  // razgovor se šalje cijeli; stari odgovori mogu biti duži od poruka kupca
  poruke: z
    .array(z.object({ ko: z.enum(['kupac', 'savjetnik']), tekst: z.string().trim().min(1).max(1000) }))
    .min(1)
    .max(20)
    .refine((p) => p.at(-1)?.ko === 'kupac' && p.every((x) => x.ko === 'savjetnik' || x.tekst.length <= 500)),
  zapis: z.string().max(2000),
  jezik: z.string().refine(jeJezik),
})

export const POST: APIRoute = async (c) => {
  if (!saSajta(c.request)) return greska('zahtjev')
  const b = await tijelo(c.request, 60_000)
  let sirovo: unknown = null
  try {
    sirovo = JSON.parse(new TextDecoder().decode(b ?? new Uint8Array()))
  } catch {
    return greska('zahtjev')
  }
  const p = oblik.safeParse(sirovo)
  const k = p.success ? procitaj(p.data.zapis) : null
  if (!p.success || !k || 'greska' in k) return greska('zahtjev')
  if (!kljuc) return greska('ai_nedostupan')
  try {
    const adresa = adresaPosjetioca(c.request, () => c.clientAddress)
    const r = limit.rezervisi('poruke', adresa, NAJVISE.poruka)
    if ('greska' in r) return greska(r.greska, r.kada)
    try {
      const { odgovor, cijena } = await savjet({ kljuc }, k.kuhinja, p.data.poruke, p.data.jezik)
      r.uspjelo(cijena)
      return json({ ...odgovor, preostalo: limit.stanje(adresa).poruke })
    } catch (e) {
      r.nijeUspjelo(e instanceof Neuspjeh ? e.cijena : null)
      zapisiGresku('savjetnik', e)
      return greska(e instanceof Neuspjeh && e.razlog === 'odbijeno' ? 'odbijeno' : 'ai_nedostupan')
    }
  } catch (e) {
    zapisiGresku('savjetnik', e)
    return greska('ai_nedostupan')
  }
}
