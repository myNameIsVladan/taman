// Slika kuhinje koja se kupcu sviđa prelazi sa stranice na stranicu samo u njegovom pregledaču, i briše se čim se pročita.
import { ostava } from '../ponasanje/ostava.ts'

const KLJUC = 'uzor'
const spremiste = ostava('sessionStorage')
/** Smanjena, da stane u ostavu kartice. Vraća false kad ne može, pa kupac sliku bira ponovo. */
export async function ostaviUzor(slika: Blob): Promise<boolean> {
  try {
    const b = await createImageBitmap(slika)
    const k = Math.min(1, 1280 / Math.max(b.width, b.height))
    const platno = document.createElement('canvas')
    platno.width = Math.round(b.width * k)
    platno.height = Math.round(b.height * k)
    platno.getContext('2d')?.drawImage(b, 0, 0, platno.width, platno.height)
    b.close()
    spremiste?.setItem(KLJUC, platno.toDataURL('image/jpeg', 0.85))
    return !!spremiste
  } catch {
    return false
  }
}
export async function uzmiUzor(): Promise<File | null> {
  try {
    const a = spremiste?.getItem(KLJUC)
    spremiste?.setItem(KLJUC, '')
    if (!a) return null
    return new File([await (await fetch(a)).blob()], 'uzor.jpg', { type: 'image/jpeg' })
  } catch {
    return null
  }
}
