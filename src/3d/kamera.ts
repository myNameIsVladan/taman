// Gdje kamera stoji za svaki oblik kuhinje i koliko široko gleda da stane sve što treba.
import * as THREE from 'three'
import type { Kuhinja } from '../kuhinja/model.ts'
import { kutije, type Okvir, uSobu, vrhKuhinje } from './prostor.ts'
import { slobodno } from './setnja.ts'

export type Pogled = 'cijela' | 'izbliza' | 'ladica'
export type Mjesto = { p: THREE.Vector3; c: THREE.Vector3; fov: number }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

export type Rub = { x: number; y: number; sx: number; sy: number }
export const BEZ_RUBA: Rub = { x: 0, y: 0, sx: 1, sy: 1 }

/** Isto mjesto kao za cijelu kuhinju, ali bliže: izabrani element i oko tri metra niza oko njega. */
export function uzElement(
  cijela: Mjesto,
  o: Okvir,
  el: number,
  gore: boolean,
  aspekt: number,
  rub: Rub,
  vrh: number,
): Mjesto | null {
  const e = (gore ? o.gornji : o.donji).find((x) => x.i === el)
  if (!e) return null
  const pola = Math.min(3, o.duzina) / 2
  const u = Math.min(o.duzina - pola, Math.max(pola, (e.a + e.b) / 2))
  const c = V(...uSobu(o, u, o.ostrvo ? 0.7 : vrh / 2 + 0.05, 0.4))
  const K = new THREE.PerspectiveCamera(14, aspekt, 0.05, 60)
  K.position.copy(cijela.p)
  K.lookAt(c)
  K.updateMatrixWorld()
  const tacke = [u - pola, u + pola].flatMap((x) =>
    [0.05, o.ostrvo ? 0.95 : vrh].map((y) => V(...uSobu(o, x, y, 0.62))),
  )
  for (; K.fov < cijela.fov; K.fov += 0.5) {
    K.updateProjectionMatrix()
    const staje = tacke.every((t) => {
      const q = t.clone().project(K)
      return Math.abs(q.x) < 0.97 * rub.sx && Math.abs(q.y) < 0.95 * rub.sy
    })
    if (staje) break
  }
  return { p: cijela.p, c, fov: K.fov }
}

export function pogledi(
  k: Kuhinja,
  O: Okvir[],
  aspekt: number,
  rub: Rub = BEZ_RUBA,
  /** Element čija se ladica otvara. */
  uLadici?: { niz: number; el: number },
): Record<Pogled, Mjesto> & { ugao: number; siri: number } {
  const W = k.prostor.sirina / 100
  const D = k.prostor.dubina / 100
  const vrh = vrhKuhinje(k.prostor.visina)
  const glavni = O.find((o) => o.niz.mjesto === 0) ?? (O[0] as Okvir)
  const sredina = glavni.o[0] + (glavni.x[0] * glavni.duzina) / 2
  const krak = O.find((o) => o.niz.mjesto === 1 || o.niz.mjesto === 3)
  let p: THREE.Vector3
  let c: THREE.Vector3
  let siri = 0.9
  // prozor na lijevom zidu ostaje u kadru kad kamera stoji desno od sredine, i obrnuto
  const svjetloDesno = k.otvori.some((o) => o.zid === 1) && !k.otvori.some((o) => o.zid === 3)
  const s = svjetloDesno ? -1 : 1
  if (k.oblik === 'paralelna') {
    const odDesno = !k.otvori.some((o) => o.zid === 1)
    const L = Math.max(...O.map((o) => o.duzina))
    // dalje od reda sa visokim ormarima, da ne pokriju pola slike
    const visoki = (o: Okvir) => o.donji.filter((e) => e.vrsta === 'frizider' || e.vrsta === 'rerna').length
    const drugi = O.find((o) => o !== glavni) ?? glavni
    const strana = visoki(glavni) > visoki(drugi) ? 0.62 : visoki(drugi) > visoki(glavni) ? 0.38 : 0.5
    p = V(odDesno ? W + 1 : -1, 1.5, D * strana)
    c = V(odDesno ? W - L * 0.62 : L * 0.62, 1.08, D * 0.47)
    siri = 0.55
  } else if (k.oblik === 'L' && krak) {
    const desno = krak.niz.mjesto === 1
    const dub = krak.duzina
    const d = Math.max(4.4, Math.hypot(glavni.duzina, dub) + 1.6)
    c = V(desno ? W - glavni.duzina * 0.36 : glavni.duzina * 0.36, 1.14, dub * 0.3)
    p = V(Math.min(W - 0.7, Math.max(0.7, c.x + (desno ? -0.5 : 0.5) * d)), 1.5, c.z + 0.86 * d)
    siri = 0.7
  } else if (k.oblik === 'U') {
    c = V(sredina + 0.05 * s, 1.1, D * 0.24)
    p = V(sredina + 0.55 * s, 1.55, Math.max(5.6, D + 2.2))
    siri = 0.6
  } else {
    c = V(sredina - 0.1 * s, 1.2, 0.4)
    p = V(sredina + 0.65 * s, 1.36, Math.max(5.4, Math.min(6.7, glavni.duzina + 2.5)))
  }
  const K = new THREE.PerspectiveCamera(30, aspekt, 0.05, 60)
  K.position.copy(p)
  K.lookAt(c)
  K.updateMatrixWorld()
  const tacke: THREE.Vector3[] = []
  for (const o of O) {
    // kraci U i paralelne kuhinje idu ka kameri, pa im se bliži kraj smije izgubiti iz kadra
    const ukadar = k.oblik === 'U' && o !== glavni ? 0.62 : k.oblik === 'paralelna' ? 0.68 : 1
    const visoko = o.ostrvo ? 0.95 : vrh + 0.17
    const dalji = o.x[0] * p.x + o.x[2] * p.z > o.o[0] * o.x[0] + o.o[2] * o.x[2] + o.duzina / 2 ? 0 : o.duzina
    const blizi = dalji === 0 ? o.duzina * ukadar : o.duzina * (1 - ukadar)
    for (const u of [dalji, blizi]) for (const y of [0.1, visoko]) tacke.push(V(...uSobu(o, u, y, 0.62)))
  }
  for (K.fov = 26; K.fov < 74; K.fov += 0.5) {
    K.updateProjectionMatrix()
    if (
      tacke.every((t) => {
        const q = t.clone().project(K)
        return Math.abs(q.x) < 0.93 * rub.sx && Math.abs(q.y) < 0.9 * rub.sy
      })
    )
      break
  }
  const lik = (u: number, y: number, v: number) => V(...uSobu(glavni, u, y, v))
  const L = glavni.duzina
  const uzak = aspekt < 1.2
  const sudopera = glavni.donji.find((e) => e.vrsta === 'sudopera') ?? glavni.donji[0]
  const m = sudopera ? (sudopera.a + sudopera.b) / 2 : L / 2
  // izbliza: ukoso prema sudoperi, sa strane na kojoj kamera ima gdje da stane
  const Pr = { w: W, d: D, kutije: kutije(k, O) }
  const prva = m > L / 2 ? -1 : 1
  const gdje = [1.35, 1, 0.65, 0.3]
    .flatMap((a) => [prva, -prva].flatMap((st) => [1.55, 1.2].map((v) => ({ u: m + st * a, v, st }))))
    .find(({ u, v }) => {
      const q = uSobu(glavni, u, 0, v)
      return slobodno(Pr, q[0], q[2])
    }) ?? { u: m, v: 1.3, st: prva }
  const red = O.flatMap((o) =>
    o.donji.filter((e) => e.vrsta === 'ladice' || e.vrsta === 'ploca').map((e) => ({ o, e, w: e.b - e.a })),
  )
  const lad =
    red.find((x) => uLadici && O.indexOf(x.o) === uLadici.niz && x.e.i === uLadici.el) ??
    red.sort((a, b) => b.w - a.w)[0]
  const ls = lad ? (lad.e.a + lad.e.b) / 2 : m
  const lo = lad?.o ?? glavni
  return {
    cijela: { p, c, fov: K.fov },
    izbliza: { p: lik(gdje.u, 1.34, gdje.v), c: lik(m - gdje.st * 0.15, 0.98, 0.2), fov: uzak ? 48 : 38 },
    ladica: { p: V(...uSobu(lo, ls - 0.5, 1.62, 1.62)), c: V(...uSobu(lo, ls, 0.72, 0.62)), fov: uzak ? 46 : 38 },
    ugao: Math.atan2(p.x - c.x, p.z - c.z),
    siri,
  }
}
