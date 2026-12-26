// Koliko je posjetiocu ostalo danas i da li AI radi; služi i kao provjera da server radi.
import type { APIRoute } from 'astro'
import { json, zapisiGresku } from '../../server/odgovor.ts'
import { adresaPosjetioca, kljuc, limit } from '../../server/okolina.ts'
import { NAJVISE } from '../../server/openai.ts'

export const prerender = false
export const GET: APIRoute = (c) => {
  try {
    const ima = !!kljuc && limit.imaNovca(NAJVISE.slika)
    return json({
      ...limit.stanje(adresaPosjetioca(c.request, () => c.clientAddress)),
      ukljuceno: !!kljuc,
      ...(kljuc && !ima ? { mjesecni: true, kada: limit.sljedeciMjesec() } : { kada: limit.sljedeciDan() }),
    })
  } catch (e) {
    zapisiGresku('stanje', e)
    return json({ slike: 0, poruke: 0, citanja: 0, ukljuceno: false })
  }
}
