// Fotografija prije slanja: uspravljena, smanjena i bez ijednog skrivenog podatka (FR-081). Sve se radi u pregledaču.
import { bezPodataka, mjereZaSlanje, NAJVISE } from './jpeg.ts'

export type LosaFotografija = 'format' | 'velika' | 'mala'
const NAJVECI_FAJL = 30e6
/** Umanjene slike iz pretrage imaju oko 300 tačaka i još su upotrebljive; pred slanje se uvećaju. */
const NAJMANJA_STRANA = 240
const OSTRA_STRANA = 800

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
type Nacrtano = { w: number; h: number; slika: Blob | LosaFotografija }
async function nacrtaj(izvor: Blob, najmanja = 0): Promise<Nacrtano> {
  let slika: ImageBitmap
  try {
    slika = await createImageBitmap(izvor, { imageOrientation: 'from-image' })
  } catch {
    return { w: 0, h: 0, slika: 'format' }
  }
  const { width: w, height: h } = slika
  try {
    if (Math.max(w, h) < najmanja) return { w, h, slika: 'mala' }
    const m = mjereZaSlanje(w, h)
    const platno = document.createElement('canvas')
    platno.width = m.w
    platno.height = m.h
    const c = platno.getContext('2d')
    if (!c) return { w, h, slika: 'format' }
    c.imageSmoothingQuality = 'high'
    // providna slika bi u JPEG-u postala crna
    c.fillStyle = '#fff'
    c.fillRect(0, 0, m.w, m.h)
    c.drawImage(slika, m.x, m.y, m.iw, m.ih, 0, 0, m.w, m.h)
    return { w, h, slika: (await uSlanje(platno)) ?? 'format' }
  } finally {
    slika.close()
  }
}
/** „sitna“: prolazi, ali rezultat neće biti oštar. */
export async function pripremi(fajl: File): Promise<Nacrtano & { sitna: boolean }> {
  if (fajl.size > NAJVECI_FAJL) return { w: 0, h: 0, slika: 'velika', sitna: false }
  const r = await nacrtaj(fajl, NAJMANJA_STRANA)
  return { ...r, sitna: Math.max(r.w, r.h) < OSTRA_STRANA }
}
/** Slika kuhinje iz 3D-a ide istim putem. */
export async function pripremiRender(adresa: string): Promise<Blob | null> {
  const { slika } = await nacrtaj(await (await fetch(adresa)).blob())
  return typeof slika === 'string' ? null : slika
}

/** Klik dok se izabrana slika još priprema čeka da ona bude gotova; ponovljen klik u međuvremenu ne važi. */
export function redom() {
  let posao: Promise<unknown> = Promise.resolve()
  let ceka = false
  return {
    pripremi(f: () => Promise<void>) {
      posao = Promise.allSettled([posao, f()])
    },
    async poslije(f: () => unknown) {
      if (ceka) return
      ceka = true
      await posao
      ceka = false
      f()
    },
  }
}
