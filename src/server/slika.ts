// Slike koje stižu sa sajta: samo mali JPEG bez skrivenih podataka; pregledač ih takve i šalje (FR-081).
import { NAJVISE, procitajJpeg } from '../ponasanje/jpeg.ts'
import { tijelo } from './odgovor.ts'

export async function jpeg(x: FormDataEntryValue | null) {
  if (!(x instanceof File) || x.size > NAJVISE.bajtova) return null
  const b = new Uint8Array(await x.arrayBuffer())
  const m = procitajJpeg(b)
  return m && !m.skriveno && Math.max(m.sirina, m.visina) <= NAJVISE.strana ? { b, ...m } : null
}
export async function obrazac(z: Request, slika: number): Promise<FormData | 'losa_slika' | 'zahtjev'> {
  const b = await tijelo(z, slika * NAJVISE.bajtova + 20_000)
  if (!b) return 'losa_slika'
  try {
    return await new Response(b, { headers: { 'content-type': z.headers.get('content-type') ?? '' } }).formData()
  } catch {
    return 'zahtjev'
  }
}
