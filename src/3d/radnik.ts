// Račun svjetla u pozadini: slika se za to vrijeme ne zaustavlja (T025).
import { izracunajMape, type ZahtjevMapa } from './mape.ts'

const kontekst = self as unknown as {
  onmessage: (e: MessageEvent<{ br: number; z: ZahtjevMapa }>) => void
  postMessage: (p: unknown, prenos: Transferable[]) => void
}
kontekst.onmessage = ({ data: { br, z } }) => {
  const m = izracunajMape(z)
  kontekst.postMessage({ br, m }, [m.nizovi.buffer, m.soba.buffer])
}
