// Listovi u stranici i PDF iz njih; koriste ih „Moja kuhinja“ i „Nacrt“.
import { firma } from '../firma/firma.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { LIST_H, LIST_W, listovi } from '../nacrt/listovi.ts'
import { listoviZaMajstora } from '../nacrt/majstor.ts'
import { imeKuhinje } from '../nacrt/sadrzaj.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { el } from './dom.ts'

const danas = (j: Jezik) => {
  const d = new Date()
  if (j === 'en') return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}.`
}
/** Nacrt za kupca ili za radionicu. */
export type Komplet = 'kupac' | 'majstor'
export function ispisiListove(okvir: HTMLElement, k: Kuhinja, j: Jezik, slika: string | null, za: Komplet = 'kupac') {
  const datum = danas(j)
  const L = za === 'majstor' ? listoviZaMajstora(k, { j, datum }) : listovi(k, { j, slika, datum })
  okvir.replaceChildren(
    ...L.map((l) => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      s.setAttribute('viewBox', `0 0 ${LIST_W} ${LIST_H}`)
      s.setAttribute('class', 'a4')
      s.setAttribute('role', 'img')
      s.setAttribute('aria-label', l.opis)
      s.innerHTML = l.svg
      return s
    }),
  )
}

const imeFajla = (k: Kuhinja, j: Jezik) =>
  `${firma.ime} ${imeKuhinje(k, j)}`
    .toLowerCase()
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Pravi i preuzima PDF. Ako telefon ne započne preuzimanje sam, ostaje veza do istog fajla. */
export function dugmeZaPdf(
  dugme: HTMLElement,
  stanje: HTMLElement,
  j: Jezik,
  daj: () => Promise<{ kuhinja: Kuhinja; okvir: HTMLElement; za?: Komplet }>,
) {
  const T = tekst(j).moja
  let radi = false
  let stari = ''
  dugme.addEventListener('click', async () => {
    if (radi) return
    radi = true
    stanje.textContent = T.pravim
    try {
      const [{ pdfOd }, { kuhinja, okvir, za }] = await Promise.all([import('../nacrt/pdf.ts'), daj()])
      const naslov = `${za === 'majstor' ? tekst(j).izr.naslov : tekst(j).nac.naslov}: ${imeKuhinje(kuhinja, j)}`
      const fajl = await pdfOd([...okvir.querySelectorAll<SVGSVGElement>('svg.a4')], naslov, firma.ime)
      URL.revokeObjectURL(stari)
      stari = URL.createObjectURL(fajl)
      const ime = `${imeFajla(kuhinja, j)}${za === 'majstor' ? (j === 'en' ? '-workshop' : '-za-majstora') : ''}.pdf`
      el('a', { href: stari, download: ime }).click()
      stanje.replaceChildren(
        `${T.preuzeto} `,
        el('a', { href: stari, target: '_blank', rel: 'noopener' }, T.otvoritePdf),
      )
    } catch (e) {
      console.warn(e)
      stanje.textContent = T.nijeUspjelo
    } finally {
      radi = false
    }
  })
}
