// Šta je u izvlačnim elementima i na otvorenim policama.
import type * as THREE from 'three'
import { kv, lat } from './geometrija.ts'
import type { Materijali } from './materijali.ts'

const FLASA: [number, number][] = [
  [0, 0],
  [0.031, 0],
  [0.033, 0.004],
  [0.033, 0.16],
  [0.028, 0.18],
  [0.0145, 0.2],
  [0.012, 0.25],
  [0.0145, 0.252],
  [0.0145, 0.262],
  [0, 0.262],
]
const TEGLA: [number, number][] = [
  [0, 0],
  [0.034, 0],
  [0.036, 0.004],
  [0.036, 0.09],
  [0.033, 0.096],
  [0.036, 0.098],
  [0.036, 0.116],
  [0, 0.118],
]
/** Žičana korpa sa bocama ili teglama, između x0 i x1 i od z0 do z1. */
export function korpa(
  g: THREE.Object3D,
  M: Materijali,
  x0: number,
  x1: number,
  y: number,
  z0: number,
  z1: number,
  boce: boolean,
) {
  const S = 0.0028
  kv(g, M.unutra, x0, x1, y, y + 0.008, z0, z1, { r: 0 })
  for (const h of [0.05, 0.1]) {
    kv(g, M.celik, x0, x0 + 2 * S, y + h - S, y + h + S, z0, z1, { r: 0 })
    kv(g, M.celik, x1 - 2 * S, x1, y + h - S, y + h + S, z0, z1, { r: 0 })
    kv(g, M.celik, x0, x1, y + h - S, y + h + S, z0, z0 + 2 * S, { r: 0 })
    kv(g, M.celik, x0, x1, y + h - S, y + h + S, z1 - 2 * S, z1, { r: 0 })
  }
  const kolona = Math.max(1, Math.floor((x1 - x0) / 0.082))
  const redova = Math.floor((z1 - z0 - 0.02) / 0.086)
  for (let i = 0; i < kolona; i++)
    for (let r = 0; r < redova; r++) {
      const x = x0 + ((i + 0.5) * (x1 - x0)) / kolona
      const z = z0 + 0.01 + ((r + 0.5) * (z1 - z0 - 0.02)) / redova
      if (boce && (i + r) % 3 !== 2) lat(g, r % 2 ? M.boca : M.limun, FLASA, x, y + 0.008, z, 18)
      else lat(g, (i + r) % 2 ? M.keramika : M.keramika2, TEGLA, x, y + 0.008, z, 18)
    }
}

/** Dvije kante jedna iza druge, na izvlačnom ramu. */
export function kante(g: THREE.Object3D, M: Materijali, x0: number, x1: number, y: number, z0: number, z1: number) {
  const s = (z0 + z1) / 2
  kv(g, M.celik, x0, x1, y, y + 0.012, z0, z1, { r: 0 })
  for (const [a, b, mat] of [
    [z0 + 0.01, s - 0.006, M.crnoMat],
    [s + 0.006, z1 - 0.012, M.celik],
  ] as const) {
    const [p, q] = [x0 + 0.012, x1 - 0.012]
    const [d, v] = [y + 0.014, y + 0.44]
    kv(g, mat, p, p + 0.006, d, v, a, b, { r: 0.002 })
    kv(g, mat, q - 0.006, q, d, v, a, b, { r: 0.002 })
    kv(g, mat, p, q, d, v, a, a + 0.006, { r: 0.002 })
    kv(g, mat, p, q, d, v, b - 0.006, b, { r: 0.002 })
    kv(g, mat, p, q, d, d + 0.01, a, b, { r: 0 })
    kv(g, mat, p - 0.004, q + 0.004, v - 0.012, v, a - 0.003, a + 0.009, { r: 0.002 })
    kv(g, mat, p - 0.004, q + 0.004, v - 0.012, v, b - 0.009, b + 0.003, { r: 0.002 })
  }
}

const TANJIR: [number, number][] = [
  [0, 0.004],
  [0.07, 0.004],
  [0.128, 0.022],
  [0.126, 0.0245],
  [0.07, 0.008],
]
const CINIJA: [number, number][] = [
  [0, 0],
  [0.038, 0],
  [0.066, 0.03],
  [0.078, 0.055],
  [0.062, 0.033],
]
/** Mirno posuđe na otvorenoj polici: malo stvari, pa polica ostaje polica. */
export function naOtvorenoj(
  g: THREE.Object3D,
  M: Materijali,
  a: number,
  c: number,
  y: number,
  red: number,
  z: number,
  visina: number,
) {
  const w = c - a
  const uz = (r: number) => a + r + 0.03
  if (w < 0.3) {
    if (visina > 0.28 && red % 2 === 0) lat(g, M.boca, FLASA, (a + c) / 2, y, z, 24)
    else lat(g, M.keramika, TEGLA, (a + c) / 2, y, z, 24)
    return
  }
  if (red % 3 === 0) {
    for (let j = 0; j < 6; j++) lat(g, j % 2 ? M.keramika2 : M.keramika, TANJIR, uz(0.128), y + j * 0.0085, z, 36)
    if (w > 0.45) for (let j = 0; j < 3; j++) lat(g, M.keramika2, CINIJA, c - 0.12, y + j * 0.016, z, 28)
  } else if (red % 3 === 1) {
    for (let j = 0; j < 4; j++) lat(g, M.keramika, CINIJA, uz(0.078), y + j * 0.016, z, 28)
    if (w > 0.45) for (const q of [0.06, 0.145]) lat(g, q > 0.1 ? M.keramika2 : M.keramika, TEGLA, c - q, y, z, 24)
  } else
    for (let i = 0; i < Math.min(4, Math.floor((w - 0.06) / 0.09)); i++)
      lat(g, i % 2 ? M.keramika2 : M.keramika, TEGLA, uz(0.036) + i * 0.09, y, z, 24)
}
