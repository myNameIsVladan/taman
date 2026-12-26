// PDF u pregledaču: tekst ostaje tekst, crteži ostaju linije. Biblioteke se učitavaju tek kad kupac zatraži PDF.
import type { jsPDF } from 'jspdf'

const PISMO = 'Sofia'
/** A4 položeno, u milimetrima. */
const LIST = { w: 297, h: 210 }

const uBase64 = async (put: string) => {
  const o = await fetch(put)
  if (!o.ok) throw new Error(`Font nije učitan: ${put}`)
  const b = new Uint8Array(await o.arrayBuffer())
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return btoa(s)
}

/** Prazan dokument sa ugrađenim slovima. */
async function noviPdf(naslov: string, firma: string): Promise<jsPDF> {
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
async function crtez(pdf: jsPDF, svg: SVGSVGElement, x: number, y: number, sirina: number, visina: number) {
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
      const jako = Number(c.fontWeight) >= 600
      e.setAttribute('font-weight', jako ? 'bold' : 'normal')
      // širina se mjeri slovima iz PDF-a: svg2pdf je mjeri slovima pregledača, pa desne ivice pobjegnu
      const dio = c.textAnchor === 'end' ? 1 : c.textAnchor === 'middle' ? 0.5 : 0
      if (dio && !e.children.length) {
        pdf.setFont(PISMO, jako ? 'bold' : 'normal')
        const sirina = pdf.getStringUnitWidth(e.textContent ?? '') * Number.parseFloat(c.fontSize)
        e.setAttribute('x', String(Number(e.getAttribute('x')) - sirina * dio))
        e.setAttribute('text-anchor', 'start')
      }
    }
    e.removeAttribute('class')
    e.removeAttribute('style')
  }
  if (!kopija.getAttribute('viewBox')) kopija.setAttribute('viewBox', `0 0 ${svg.clientWidth} ${svg.clientHeight}`)
  // mjerenje je mijenjalo pismo, a svg2pdf kreće od zatečenog
  pdf.setFont(PISMO, 'normal')
  await pdf.svg(kopija, { x, y, width: sirina, height: visina })
}

/** Listovi sa strane kao jedan PDF; vraća fajl, a preuzima ga pozivalac. */
export async function pdfOd(listovi: SVGSVGElement[], naslov: string, firma: string): Promise<Blob> {
  const pdf = await noviPdf(naslov, firma)
  for (const [i, l] of listovi.entries()) {
    if (i) pdf.addPage()
    await crtez(pdf, l, 0, 0, LIST.w, LIST.h)
  }
  return pdf.output('blob')
}
