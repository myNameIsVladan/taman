// Šetnja iz visine očiju: tastatura, prevlačenje i dodir poda, bez prolaska kroz zid i elemente.
import type { Kutija } from './prostor.ts'

export const OCI = 1.62
const RAZMAK = 0.3
export type Hod = { x: number; z: number; u: number; v: number; ka: [number, number] | null }
export type Smjer = 'n' | 'z' | 'l' | 'd'
export const TIPKE: Record<string, Smjer> = {
  ArrowUp: 'n',
  w: 'n',
  ArrowDown: 'z',
  s: 'z',
  ArrowLeft: 'l',
  a: 'l',
  ArrowRight: 'd',
  d: 'd',
}

export type Prostor = { w: number; d: number; kutije: Kutija[] }
export const slobodno = (P: Prostor, x: number, z: number) =>
  x > RAZMAK &&
  x < P.w - RAZMAK &&
  z > RAZMAK &&
  z < P.d - RAZMAK &&
  !P.kutije.some((k) => k[2] < 1 && x > k[0] - RAZMAK && x < k[1] + RAZMAK && z > k[4] - RAZMAK && z < k[5] + RAZMAK)

/** Slobodno mjesto najbliže željenom; soba koja nema slobodnog mjesta ne dobija šetnju. */
export function pocetak(P: Prostor, x: number, z: number): [number, number] | null {
  let b: [number, number] | null = null
  let n = Number.POSITIVE_INFINITY
  for (let i = RAZMAK + 0.02; i < P.w; i += 0.1)
    for (let j = RAZMAK + 0.02; j < P.d; j += 0.1) {
      const r = (i - x) ** 2 + (j - z) ** 2
      if (r < n && slobodno(P, i, j)) {
        n = r
        b = [i, j]
      }
    }
  return b
}

/** Jedan korak; vraća da li se pogled pomjerio. */
export function korak(h: Hod, P: Prostor, tipke: ReadonlySet<Smjer>, dt: number): boolean {
  let f = (tipke.has('n') ? 1 : 0) - (tipke.has('z') ? 1 : 0)
  let b = (tipke.has('d') ? 1 : 0) - (tipke.has('l') ? 1 : 0)
  if (f || b) h.ka = null
  let [dx, dz] = [Math.sin(h.u) * f + Math.cos(h.u) * b, -Math.cos(h.u) * f + Math.sin(h.u) * b]
  if (h.ka) {
    ;[dx, dz] = [h.ka[0] - h.x, h.ka[1] - h.z]
    if (Math.hypot(dx, dz) < 0.03) {
      h.ka = null
      return false
    }
    f = 1
    b = 0
  }
  const l = Math.hypot(dx, dz)
  if (!l) return false
  const put = Math.min(1.25 * dt, h.ka ? l : 1)
  const [x, z] = [h.x, h.z]
  if (slobodno(P, h.x + (dx / l) * put, h.z)) h.x += (dx / l) * put
  if (slobodno(P, h.x, h.z + (dz / l) * put)) h.z += (dz / l) * put
  const pomak = Math.hypot(h.x - x, h.z - z) > 1e-5
  if (!pomak) h.ka = null
  return pomak
}
