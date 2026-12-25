// PDF u pregledaču: tekst ostaje tekst, crteži ostaju linije. Biblioteke se učitavaju tek kad kupac zatraži PDF.
import type { jsPDF } from 'jspdf'

const PISMO = 'Sofia'
/** A4 položeno, u milimetrima. */
export const LIST = { w: 297, h: 210, rub: 12 }
export type Pdf = jsPDF

const uBase64 = async (put: string) => {
  const o = await fetch(put)
  if (!o.ok) throw new Error(`Font nije učitan: ${put}`)
  const b = new Uint8Array(await o.arrayBuffer())
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return btoa(s)
}

/** Prazan dokument sa ugrađenim slovima; ostale strane dodaje pozivalac sa addPage(). */
export async function noviPdf(naslov: string, firma: string): Promise<Pdf> {
  const [{ jsPDF }, obicno, jako] = await Promise.all([
    import('jspdf'),
    uBase64('/fontovi/pdf-400.ttf'),
    uBase64('/fontovi/pdf-700.ttf'),
    import('svg2pdf.js'),
  ])
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  pdf.setProperties({ title: naslov, author: firma, creator: firma })
  pdf.addFileToVFS('pdf-400.ttf', obicno).addFont('pdf-400.ttf', PISMO, 'normal')
  pdf.addFileToVFS('pdf-700.ttf', jako).addFont('pdf-700.ttf', PISMO, 'bold')
  pdf.setFont(PISMO, 'normal')
  return pdf
}

type Stil = { velicina?: number; jako?: boolean; boja?: string; desno?: boolean; sirina?: number }
/** Tekst sa osnovnom linijom na y (mm); velicina je u tačkama. */
export function tekst(pdf: Pdf, sta: string, x: number, y: number, s: Stil = {}) {
  pdf
    .setFont(PISMO, s.jako ? 'bold' : 'normal')
    .setFontSize(s.velicina ?? 12)
    .setTextColor(s.boja ?? '#15181B')
    .text(sta, x, y, { align: s.desno ? 'right' : 'left', ...(s.sirina ? { maxWidth: s.sirina } : {}) })
}

const STILOVI = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-opacity',
  'opacity',
  'font-size',
  'text-anchor',
] as const

/**
 * Crtež sa stranice kao linije u PDF-u. Boje i debljine dolaze iz CSS-a, koji PDF ne vidi,
 * pa se prvo prepišu na same elemente. Crtež mora biti prikazan na stranici.
 */
export async function crtez(pdf: Pdf, svg: SVGSVGElement, x: number, y: number, sirina: number, visina: number) {
  const kopija = svg.cloneNode(true) as SVGSVGElement
  const izvor = [svg, ...svg.querySelectorAll<SVGElement>('*')]
  for (const [i, e] of [kopija, ...kopija.querySelectorAll<SVGElement>('*')].entries()) {
    const c = getComputedStyle(izvor[i] as Element)
    if (c.display === 'none') {
      e.setAttribute('visibility', 'hidden')
      continue
    }
    for (const s of STILOVI) {
      const v = c.getPropertyValue(s)
      if (v && v !== 'none') e.setAttribute(s, v)
      else if (v === 'none') e.setAttribute(s, 'none')
    }
    if (e.tagName === 'text' || e.tagName === 'tspan') {
      e.setAttribute('font-family', PISMO)
      e.setAttribute('font-weight', Number(c.fontWeight) >= 600 ? 'bold' : 'normal')
    }
    e.removeAttribute('class')
    e.removeAttribute('style')
  }
  if (!kopija.getAttribute('viewBox')) kopija.setAttribute('viewBox', `0 0 ${svg.clientWidth} ${svg.clientHeight}`)
  await pdf.svg(kopija, { x, y, width: sirina, height: visina })
}

/** Slika isječena da popuni zadati okvir, kao object-fit: cover. */
export function slika(pdf: Pdf, img: HTMLImageElement, x: number, y: number, sirina: number, visina: number) {
  const c = document.createElement('canvas')
  c.width = Math.min(img.naturalWidth, Math.round((sirina / 25.4) * 200))
  c.height = Math.round((c.width * visina) / sirina)
  const k = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight)
  const [w, h] = [img.naturalWidth * k, img.naturalHeight * k]
  const g = c.getContext('2d')
  if (!g) throw new Error('Slika se ne može pripremiti za PDF')
  g.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h)
  pdf.addImage(c.toDataURL('image/jpeg', 0.86), 'JPEG', x, y, sirina, visina)
}
