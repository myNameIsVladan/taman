// Listovi nacrta: odmah bez slike, pa ponovo kad 3D napravi sliku.
import { snimi } from '../3d/snimi.ts'
import { Istorija } from '../kuhinja/istorija.ts'
import { SLIKA } from '../nacrt/listovi.ts'
import { javi } from '../ponasanje/javi.ts'
import { ostava } from '../ponasanje/ostava.ts'
import type { Jezik } from '../tekst/index.ts'
import { nadji, svi } from './dom.ts'
import { dugmeZaPdf, ispisiListove } from './papir.ts'
import { adresa, izLinka, ogledna } from './ulaz.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const link = izLinka(j)
const k = link?.k ?? (link ? null : Istorija.sacuvana(ostava())) ?? ogledna
if (link?.poruka) javi(link.poruka)
for (const a of svi<HTMLAnchorElement>('[data-na]')) a.href = adresa(j, a.dataset.na ?? '', k)

const okvir = nadji('[data-listovi]')
const stanje = nadji('[data-pdf-stanje]')
let slika: string | null = null
ispisiListove(okvir, k, j, null)
const gotovo = snimi(nadji('[data-scena]'), [
  {
    kuhinja: k,
    slika: { ...SLIKA, noc: 0 },
    gotovo(a) {
      slika = a
    },
  },
]).then(() => {
  ispisiListove(okvir, k, j, slika)
  document.body.dataset.spremno = ''
  if (stanje.childElementCount === 0) stanje.textContent = ''
})
dugmeZaPdf(nadji('[data-pdf]'), stanje, j, async () => {
  await gotovo
  return { kuhinja: k, okvir }
})
nadji('[data-stampaj]').addEventListener('click', async () => {
  await gotovo
  print()
})
// drugi link zalijepljen u adresu dok je strana otvorena
addEventListener('hashchange', () => location.reload())
