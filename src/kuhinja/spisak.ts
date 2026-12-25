// Spisak elemenata: isti na ekranu, u PDF-u i kao tekst uz 3D prikaz (NFR-005, FR-061).
import { type Kuhinja, type Mjesto, UGAO, type VrstaDonjeg, type VrstaGornjeg } from './model.ts'

export type Red = {
  mjesto: Mjesto
  gore: boolean
  vrsta: VrstaDonjeg | VrstaGornjeg
  sirina: number
  dubina?: number
  komada: number
}

export function spisak(k: Kuhinja): Red[] {
  const r: Red[] = []
  for (const n of k.nizovi)
    for (const [gore, elementi] of [
      [false, n.donji],
      [true, n.gornji],
    ] as const)
      for (const e of elementi) {
        if (e.vrsta === 'praznina') continue
        const isti = r.find(
          (x) => x.mjesto === n.mjesto && x.gore === gore && x.vrsta === e.vrsta && x.sirina === e.sirina,
        )
        if (isti) isti.komada++
        else
          r.push({
            mjesto: n.mjesto,
            gore,
            vrsta: e.vrsta,
            sirina: e.sirina,
            ...(e.vrsta === 'ugaoni' ? { dubina: UGAO } : {}),
            komada: 1,
          })
      }
  return r
}
