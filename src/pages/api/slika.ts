import type { APIRoute } from 'astro'
import { procitaj } from '../../kuhinja/link.ts'
import { greska, json, saSajta, zapisiGresku } from '../../server/odgovor.ts'
import { adresaPosjetioca, kljuc, limit } from '../../server/okolina.ts'
import { NAJVISE, Neuspjeh, napraviSliku } from '../../server/openai.ts'
import { jpeg, obrazac } from '../../server/slika.ts'
import { provjeriSlike, zahtjevAi, zahtjevUzor } from '../../server/zahtjev.ts'

export const prerender = false

export const POST: APIRoute = async (c) => {
  if (!saSajta(c.request)) return greska('zahtjev')
  const f = await obrazac(c.request, 2)
  if (typeof f === 'string') return greska(f)
  if (f.get('saglasnost') !== 'da') return greska('bez_saglasnosti')
  const k = procitaj(String(f.get('zapis') ?? '').slice(0, 2000))
  if ('greska' in k) return greska('zahtjev')
  const foto = await jpeg(f.get('fotografija'))
  if (!foto || foto.sirina % 16 || foto.visina % 16) return greska('losa_slika')
  // bez 3D-a na uređaju kupca slika kuhinje ne postoji, pa ostaje samo opis
  const render = f.has('kuhinja') ? await jpeg(f.get('kuhinja')) : null
  if (f.has('kuhinja') && !render) return greska('losa_slika')
  // slika tuđe kuhinje koja se kupcu sviđa ide umjesto naše
  const uzor = f.has('uzor') ? await jpeg(f.get('uzor')) : null
  if (f.has('uzor') && !uzor) return greska('losa_slika')
  const druga = uzor ?? render
  if (!kljuc) return greska('ai_nedostupan')
  try {
    const adresa = adresaPosjetioca(c.request, () => c.clientAddress)
    const r = limit.rezervisi('slike', adresa, NAJVISE.slika)
    if ('greska' in r) return greska(r.greska, r.kada)
    let placeno = 0
    try {
      const provjera = await provjeriSlike({ kljuc }, foto.b, uzor?.b)
      placeno = provjera.cijena
      if (provjera.greska) {
        r.nijeUspjelo(placeno)
        return greska(provjera.greska)
      }
      const o = await napraviSliku(
        { kljuc },
        {
          slike: druga ? [foto.b, druga.b] : [foto.b],
          zahtjev: uzor ? zahtjevUzor() : zahtjevAi(k.kuhinja, !!render),
          w: foto.sirina,
          h: foto.visina,
        },
      )
      r.uspjelo(placeno + o.cijena)
      return json({ slika: o.slika, preostalo: limit.stanje(adresa).slike })
    } catch (e) {
      const cijena = e instanceof Neuspjeh ? e.cijena : null
      r.nijeUspjelo(cijena === null ? null : cijena + placeno)
      zapisiGresku('slika', e)
      return greska(e instanceof Neuspjeh && e.razlog === 'odbijeno' ? 'odbijeno' : 'ai_nedostupan')
    }
  } catch (e) {
    zapisiGresku('slika', e)
    return greska('ai_nedostupan')
  }
}
