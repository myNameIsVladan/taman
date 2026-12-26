import type { APIRoute } from 'astro'
import { zapisi } from '../../kuhinja/link.ts'
import { ZID_SA_SLIKE } from '../../kuhinja/sa-slike.ts'
import { greska, json, saSajta, zapisiGresku } from '../../server/odgovor.ts'
import { adresaPosjetioca, kljuc, limit } from '../../server/okolina.ts'
import { NAJVISE, Neuspjeh } from '../../server/openai.ts'
import { prepoznaj } from '../../server/prepoznaj.ts'
import { jpeg, obrazac } from '../../server/slika.ts'

export const prerender = false

export const POST: APIRoute = async (c) => {
  if (!saSajta(c.request)) return greska('zahtjev')
  const f = await obrazac(c.request, 1)
  if (typeof f === 'string') return greska(f)
  if (f.get('saglasnost') !== 'da') return greska('bez_saglasnosti')
  const upis = f.get('duzina')
  const duzina = upis === null ? null : Number(upis)
  if (duzina !== null && !(Number.isInteger(duzina) && duzina >= ZID_SA_SLIKE[0] && duzina <= ZID_SA_SLIKE[1]))
    return greska('zahtjev')
  const slika = await jpeg(f.get('slika'))
  if (!slika) return greska('losa_slika')
  if (!kljuc) return greska('ai_nedostupan')
  try {
    const adresa = adresaPosjetioca(c.request, () => c.clientAddress)
    const r = limit.rezervisi('citanja', adresa, NAJVISE.poruka)
    if ('greska' in r) return greska(r.greska, r.kada)
    try {
      const { odgovor: o, cijena } = await prepoznaj({ kljuc }, slika.b, duzina)
      if (!o) {
        r.nijeUspjelo(cijena)
        return greska('nije_kuhinja')
      }
      r.uspjelo(cijena)
      const { iznova, bezDijela, cijela, odsjeceno, priblizno } = o
      const preostalo = limit.stanje(adresa).citanja
      return json({ zapis: zapisi(o.kuhinja), iznova, bezDijela, cijela, odsjeceno, priblizno, preostalo })
    } catch (e) {
      r.nijeUspjelo(e instanceof Neuspjeh ? e.cijena : null)
      zapisiGresku('prepoznaj', e)
      return greska(e instanceof Neuspjeh && e.razlog === 'odbijeno' ? 'odbijeno' : 'ai_nedostupan')
    }
  } catch (e) {
    zapisiGresku('prepoznaj', e)
    return greska('ai_nedostupan')
  }
}
