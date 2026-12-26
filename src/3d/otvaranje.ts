// Vrata, ladice i poklopci: otvaranje sa blagim zaustavljanjem i meko zatvaranje.
import type * as THREE from 'three'
import type { Pokretno } from './elementi.ts'

const UGAO_VRATA = 1.75
const UGAO_POKLOPCA = 1.45
const UGAO_PODIZNIH = 1.35
const IZVUCENO = 0.44

export const stanjeOd = (g: THREE.Object3D) =>
  g.userData as Pokretno & { mjesto: THREE.Vector3; unutra?: THREE.Object3D }

export function postaviNa(g: THREE.Object3D, t: number) {
  const u = stanjeOd(g)
  u.t = t
  if (u.vrsta === 'ladica') g.position.z = u.mjesto.z + t * IZVUCENO
  else if (u.vrsta === 'krilo') g.rotation.y = -u.smjer * t * UGAO_VRATA
  else if (u.vrsta === 'podizno') g.rotation.x = -t * UGAO_PODIZNIH
  else g.rotation.x = t * UGAO_POKLOPCA
  if (u.unutra) u.unutra.visible = t > 0.002
}
export function otvori(g: THREE.Object3D, da?: boolean) {
  const u = stanjeOd(g)
  u.cilj = (da ?? !u.cilj) ? 1 : 0
  u.od = u.t
  u.v = 0
}
/** Meko zatvaranje: brzo do pred kraj, pa polako. */
const zatvara = (v: number) =>
  v < 0.5 ? 0.86 * (1 - (1 - v / 0.5) ** 1.5) : 0.86 + 0.14 * (1 - (1 - (v - 0.5) / 0.5) ** 3)

/** Pomjeri sve što je krenulo; vraća da li se išta kreće. */
export function pomjeri(svi: THREE.Object3D[], dt: number, mirno: boolean): boolean {
  let zivo = false
  for (const g of svi) {
    const u = stanjeOd(g)
    if (u.t === u.cilj) continue
    u.v = Math.min(1, u.v + (mirno ? 1 : dt / (u.cilj ? 0.62 : 0.78)))
    const z = u.cilj ? 1 - (1 - u.v) ** 3 : zatvara(u.v)
    postaviNa(g, u.v >= 1 ? u.cilj : u.od + (u.cilj - u.od) * z)
    zivo = true
  }
  return zivo
}
