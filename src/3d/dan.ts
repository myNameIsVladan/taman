// Dan od jutra do večeri i tri ambijenta: odakle svjetlo dolazi, koliko ga je i kad se pali LED.
import type { Izbor } from '../kuhinja/model.ts'
import { okreniNebo } from './mape.ts'
import { sunceZa } from './prostor.ts'
import type { Nebo, Soba, Sunce, Vektor } from './svjetlo.ts'

/** Sunce kroz dvije površine stakla je nešto slabije od onog u računu. */
export const KROZ_STAKLO = 6.4 / 7
const A: Record<Izbor['ambijent'], { sunce: number; boja: Vektor; nebo: Vektor; suncaNaNebu: number; pogled: Vektor }> =
  {
    jutro: { sunce: 7, boja: [1, 0.86, 0.7], nebo: [1, 1, 1], suncaNaNebu: 1, pogled: [1, 1, 1] },
    sjever: { sunce: 0, boja: [1, 1, 1], nebo: [1.5, 1.62, 1.78], suncaNaNebu: 0, pogled: [0.86, 0.93, 1] },
    grad: { sunce: 3.4, boja: [1, 0.9, 0.79], nebo: [1.02, 1.04, 1.06], suncaNaNebu: 0.4, pogled: [0.9, 0.9, 0.93] },
  }
export function svjetloDana(
  a: Izbor['ambijent'],
  soba: Soba,
  nebo: Nebo,
): { nebo: Nebo; sunce: Sunce; pogled: Vektor } {
  const s = A[a]
  const { ka, jacina } = sunceZa(soba, s.sunce, s.boja)
  const n = okreniNebo(nebo, ka)
  n.slika = Float32Array.from(n.slika, (v, i) => v * (s.nebo[i % 3] as number))
  n.sunce = { ...n.sunce, jacina: n.sunce.jacina.map((x) => x * s.suncaNaNebu) as unknown as Vektor }
  return { nebo: n, sunce: { ka, jacina }, pogled: s.pogled }
}

/** v = 0 jutro, v = 1 veče. */
export const uDanu = (v: number) => {
  const t = Math.min(1, Math.max(0, v))
  return {
    noc: t * t * (3 - 2 * t),
    sunce: Math.max(0, 1 - t / 0.62),
    topliji: [1, 1 - 0.26 * t, 1 - 0.54 * t] as const,
  }
}
