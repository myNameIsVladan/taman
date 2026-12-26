import type { APIRoute } from 'astro'
import { procitaj } from '../../kuhinja/link.ts'
import { NAJVISE as FOTO, procitajJpeg } from '../../ponasanje/jpeg.ts'
import { greska, json, saSajta, tijelo, zapisiGresku } from '../../server/odgovor.ts'
import { adresaPosjetioca, kljuc, limit } from '../../server/okolina.ts'
import { NAJVISE, Neuspjeh, napraviSliku } from '../../server/openai.ts'
import { jeSoba, zahtjevAi } from '../../server/zahtjev.ts'

export const prerender = false

/** Samo mali JPEG bez skrivenih podataka; pregledač ga takvog i šalje. */
async function slika(x: FormDataEntryValue | null) {
  if (!(x instanceof File) || x.size > FOTO.bajtova) return null
  const b = new Uint8Array(await x.arrayBuffer())
  const m = procitajJpeg(b)
  return m && !m.skriveno && Math.max(m.sirina, m.visina) <= FOTO.strana ? { b, ...m } : null
}

export const POST: APIRoute = async (c) => {
  if (!saSajta(c.request)) return greska('zahtjev')
  const b = await tijelo(c.request, 2 * FOTO.bajtova + 20_000)
  if (!b) return greska('losa_slika')
  let f: FormData
  try {
    f = await new Response(b, { headers: { 'content-type': c.request.headers.get('content-type') ?? '' } }).formData()
  } catch {
    return greska('zahtjev')
  }
  if (f.get('saglasnost') !== 'da') return greska('bez_saglasnosti')
  const k = procitaj(String(f.get('zapis') ?? '').slice(0, 2000))
  if ('greska' in k) return greska('zahtjev')
  const foto = await slika(f.get('fotografija'))
  if (!foto || foto.sirina % 16 || foto.visina % 16) return greska('losa_slika')
  // bez 3D-a na uređaju kupca slika kuhinje ne postoji, pa ostaje samo opis
  const render = f.has('kuhinja') ? await slika(f.get('kuhinja')) : null
  if (f.has('kuhinja') && !render) return greska('losa_slika')
  if (!kljuc) return greska('ai_nedostupan')
  try {
    const adresa = adresaPosjetioca(c.request, () => c.clientAddress)
    const r = limit.rezervisi('slike', adresa, NAJVISE.slika)
    if ('greska' in r) return greska(r.greska, r.kada)
    let placeno = 0
    try {
      const provjera = await jeSoba({ kljuc }, foto.b)
      placeno = provjera.cijena
      if (!provjera.da) {
        r.nijeUspjelo(placeno)
        return greska('nije_soba')
      }
      const o = await napraviSliku(
        { kljuc },
        {
          slike: render ? [foto.b, render.b] : [foto.b],
          zahtjev: zahtjevAi(k.kuhinja, !!render),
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
