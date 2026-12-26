// Fotografija prije slanja: uspravljena, smanjena i bez ijednog skrivenog podatka (FR-081). Sve se radi u pregledaču.
import { bezPodataka, mjereZaSlanje, NAJVISE } from './jpeg.ts'

export type LosaFotografija = 'format' | 'velika' | 'mala'
const NAJVECI_FAJL = 30e6
const NAJMANJA_STRANA = 800

const uJpeg = (platno: HTMLCanvasElement, q: number) =>
  new Promise<Blob | null>((ok) => platno.toBlob(ok, 'image/jpeg', q))

/** Platno u JPEG do 3 MB, očišćen. */
async function uSlanje(platno: HTMLCanvasElement): Promise<Blob | null> {
  for (const q of [0.9, 0.8, 0.65]) {
    const b = await uJpeg(platno, q)
    if (b?.type !== 'image/jpeg') return null
    if (b.size <= NAJVISE.bajtova)
      return new Blob([bezPodataka(new Uint8Array(await b.arrayBuffer()))], { type: 'image/jpeg' })
  }
  return null
}
async function nacrtaj(izvor: Blob, mjere: typeof mjereZaSlanje, najmanja = 0): Promise<Blob | LosaFotografija> {
  let slika: ImageBitmap
  try {
    slika = await createImageBitmap(izvor, { imageOrientation: 'from-image' })
  } catch {
    return 'format'
  }
  try {
    if (Math.max(slika.width, slika.height) < najmanja) return 'mala'
    const m = mjere(slika.width, slika.height)
    const platno = document.createElement('canvas')
    platno.width = m.w
    platno.height = m.h
    const c = platno.getContext('2d')
    if (!c) return 'format'
    c.imageSmoothingQuality = 'high'
    // providna slika bi u JPEG-u postala crna
    c.fillStyle = '#fff'
    c.fillRect(0, 0, m.w, m.h)
    c.drawImage(slika, m.x, m.y, m.iw, m.ih, 0, 0, m.w, m.h)
    return (await uSlanje(platno)) ?? 'format'
  } finally {
    slika.close()
  }
}
export async function pripremi(fajl: File): Promise<Blob | LosaFotografija> {
  if (fajl.size > NAJVECI_FAJL) return 'velika'
  return nacrtaj(fajl, mjereZaSlanje, NAJMANJA_STRANA)
}
/** Slika kuhinje iz 3D-a ide istim putem. */
export async function pripremiRender(adresa: string): Promise<Blob | null> {
  const r = await nacrtaj(await (await fetch(adresa)).blob(), mjereZaSlanje)
  return typeof r === 'string' ? null : r
}
