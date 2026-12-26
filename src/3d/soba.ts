// Soba po mjerama: zidovi sa otvorima, prozori, vrata i pogled napolju. Strane su jednostrane, pa kamera može stajati iza zida.
import * as THREE from 'three'
import type { Kuhinja } from '../kuhinja/model.ts'
import { kv } from './geometrija.ts'
import type { Materijali } from './materijali.ts'
import { otvoriSobe } from './prostor.ts'
import type { Otvor, Soba } from './svjetlo.ts'

const DEB = 0.3
type P3 = [number, number, number]

/** Redoslijed slojeva u mape.ts: pod, plafon, zid 0, 1, 2, 3. */
const SLOJ = { pod: 0, plafon: 1, kuhinja: 2, desni: 3, naspram: 4, lijevi: 5 }

export type ImeZida = 'kuhinja' | 'desni' | 'naspram' | 'lijevi'
export function napraviSobu(
  k: Kuhinja,
  soba: Soba,
  M: Materijali,
): { g: THREE.Group; zidovi: Record<ImeZida, THREE.Group>; produzeci: Record<ImeZida, THREE.Group> } {
  const sve = new THREE.Group()
  const zidovi = {
    kuhinja: new THREE.Group(),
    desni: new THREE.Group(),
    naspram: new THREE.Group(),
    lijevi: new THREE.Group(),
  }
  const produzeci = {
    kuhinja: new THREE.Group(),
    desni: new THREE.Group(),
    naspram: new THREE.Group(),
    lijevi: new THREE.Group(),
  }
  sve.add(...Object.values(zidovi), ...Object.values(produzeci))
  let g = sve
  const { w, d, h } = soba
  const R = {
    kuhinja: { t: (a: number, y: number, v = 0): P3 => [a, y, v], L: w, okr: false },
    naspram: { t: (a: number, y: number, v = 0): P3 => [a, y, d - v], L: w, okr: true },
    lijevi: { t: (a: number, y: number, v = 0): P3 => [v, y, a], L: d, okr: true },
    desni: { t: (a: number, y: number, v = 0): P3 => [w - v, y, a], L: d, okr: false },
  }
  /** Ravna ploča iz četiri tačke; sloj daje mjesto u mapi svjetla. */
  const ravan = (tacke: P3[], mat: THREE.Material, sloj: P3[], uv?: [number, number][]) => {
    const G = new THREE.BufferGeometry()
    const red = [0, 1, 2, 0, 2, 3]
    const pos = red.flatMap((i) => tacke[i] as P3)
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    G.setAttribute(
      'sloj',
      new THREE.Float32BufferAttribute(
        red.flatMap((i) => sloj[i] as P3),
        3,
      ),
    )
    G.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        red.flatMap((i) => uv?.[i] ?? [0, 0]),
        2,
      ),
    )
    G.computeVertexNormals()
    const o = new THREE.Mesh(G, mat)
    o.receiveShadow = true
    g.add(o)
    return o
  }
  const uvp = (p: P3[]) => p.map((q) => [q[0] * 0.42, -q[2] * 0.42] as [number, number])
  const pod: P3[] = [
    [0, 0, d],
    [w, 0, d],
    [w, 0, 0],
    [0, 0, 0],
  ]
  const s01 = (p: P3[], s: number) => p.map((q) => [q[0] / w, q[2] / d, s] as P3)
  ravan(pod, M.pod, s01(pod, SLOJ.pod), uvp(pod))
  const pl: P3[] = [
    [0, h, 0],
    [w, h, 0],
    [w, h, d],
    [0, h, d],
  ]
  ravan(pl, M.plafon, s01(pl, SLOJ.plafon))

  const nevidljivo = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const sjenka = (a: P3, b: P3) => {
    const o = new THREE.Mesh(
      new THREE.BoxGeometry(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])),
      nevidljivo,
    )
    o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    o.castShadow = true
    sve.add(o)
  }
  // plafon baca sjenku da sunce ne preskoči zid
  sjenka([-DEB, h + 0.02, -DEB], [w + DEB, h + 0.3, d + DEB])

  const prozori: (Otvor & { vrata?: boolean })[] = soba.otvori
  const vrata = otvoriSobe(k).filter((o) => o.vrata)
  for (const zid of ['kuhinja', 'desni', 'naspram', 'lijevi'] as const) {
    const { t, L, okr } = R[zid]
    g = zidovi[zid]
    const strana = (a0: number, a1: number, y0: number, y1: number) => {
      if (a1 - a0 < 1e-4 || y1 - y0 < 1e-4) return
      const c: [number, number][] = okr
        ? [
            [a1, y0],
            [a0, y0],
            [a0, y1],
            [a1, y1],
          ]
        : [
            [a0, y0],
            [a1, y0],
            [a1, y1],
            [a0, y1],
          ]
      // desni zid gleda ka -x, a lijevi ka +x
      const p = c.map(([a, y]) => t(a, y))
      ravan(
        p,
        M.zid,
        c.map(([a, y]) => [a / L, y / h, SLOJ[zid]] as P3),
      )
    }
    const rupe = prozori.filter((o) => o.zid === zid).sort((a, b) => a.od - b.od)
    let a = 0
    for (const o of rupe) {
      const [b0, b1, y0, y1] = [o.od, o.od + o.sirina, o.parapet, o.parapet + o.visina]
      strana(a, b0, 0, h)
      strana(b0, b1, 0, y0)
      strana(b0, b1, y1, h)
      sjenka(t(a, 0, -0.02), t(b0, h + 0.02, -DEB))
      if (y0 > 0.01) sjenka(t(b0, 0, -0.02), t(b1, y0, -DEB))
      sjenka(t(b0, y1, -0.02), t(b1, h + 0.02, -DEB))
      a = b1
      prozor(o, y0, y1)
    }
    strana(a, L, 0, h)
    sjenka(t(a, 0, -0.02), t(L, h + 0.02, -DEB))

    function prozor(o: Otvor, y0: number, y1: number) {
      const [b0, b1] = [o.od, o.od + o.sirina]
      // dubina zida oko prozora: svjetlo kao na zidu tik uz otvor
      const uz = (x: number, y: number): P3 => [x / L, y / h, SLOJ[zid]]
      const spal = (p: P3[], s: P3) => {
        const q = okr ? [...p].reverse() : p
        ravan(q, M.stolarija, [s, s, s, s])
      }
      const D = -DEB + 0.1
      spal([t(b0, y0, 0), t(b0, y0, D), t(b0, y1, D), t(b0, y1, 0)].reverse() as P3[], uz(b0 - 0.05, (y0 + y1) / 2))
      spal([t(b1, y0, 0), t(b1, y0, D), t(b1, y1, D), t(b1, y1, 0)], uz(b1 + 0.05, (y0 + y1) / 2))
      spal([t(b0, y0, 0), t(b1, y0, 0), t(b1, y0, D), t(b0, y0, D)], [0.5, 0.5, SLOJ.pod])
      spal([t(b0, y1, 0), t(b0, y1, D), t(b1, y1, D), t(b1, y1, 0)], uz((b0 + b1) / 2, y1 + 0.05))
      const okv = (x0: number, x1: number, v0: number, v1: number) => {
        const [p, q] = [t(x0, v0, -0.13), t(x1, v1, -0.21)]
        const m = kv(
          g,
          M.stolarija,
          Math.min(p[0], q[0]),
          Math.max(p[0], q[0]),
          v0,
          v1,
          Math.min(p[2], q[2]),
          Math.max(p[2], q[2]),
          { r: 0.004 },
        )
        const n = m.geometry.getAttribute('position').count
        const s = uz((b0 + b1) / 2, 0.5)
        m.geometry.setAttribute('sloj', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => s).flat(), 3))
      }
      okv(b0, b0 + 0.055, y0, y1)
      okv(b1 - 0.055, b1, y0, y1)
      okv(b0, b1, y0, y0 + 0.055)
      okv(b0, b1, y1 - 0.055, y1)
      for (let i = 1; i < o.polja; i++) {
        const x = b0 + (o.sirina * i) / o.polja
        okv(x - 0.035, x + 0.035, y0, y1)
      }
      // pogled napolju: polukrug oko prozora, pa nema ruba ni kad se gleda ukoso
      const Rp = 9
      const lukVis = 13
      const ispod = lukVis / 4
      const luk = new THREE.CylinderGeometry(Rp, Rp, lukVis + ispod, 48, 5, true, 0, Math.PI)
      const V_ = luk.getAttribute('position') as THREE.BufferAttribute
      const U = luk.getAttribute('uv') as THREE.BufferAttribute
      // slika je 16 : 9 i preslikava se dva puta duž polukruga; iznad nje se nastavlja nebo
      // ispod slike ide njen odraz, da se kroz prozor do poda ne vidi praznina
      for (let i = 0; i < U.count; i++) {
        const v = ((V_.getY(i) + (lukVis - ispod) / 2) / lukVis) * 1.6
        // slika se ponavlja kao u ogledalu; kod užeg prozora spoj ne smije da padne na sredinu
        U.setXY(i, U.getX(i) * 2 + (o.sirina < 3 ? 0.42 : 0), Math.abs(v))
      }
      const m = new THREE.Mesh(luk, M.pogled)
      const [mx, , mz] = t((b0 + b1) / 2, 0, 0)
      m.position.set(mx, 1.2 - lukVis * 0.27 + (lukVis - ispod) / 2, mz)
      m.rotation.y = { kuhinja: Math.PI / 2, naspram: -Math.PI / 2, lijevi: Math.PI, desni: 0 }[zid]
      g.add(m)
    }
  }
  for (const o of vrata) {
    const { t, L } = R[o.zid]
    g = zidovi[o.zid]
    const dio = (a0: number, a1: number, y0: number, y1: number, v: number, mat: THREE.Material = M.stolarija) => {
      const [p, q] = [t(a0, y0, 0), t(a1, y1, v)]
      const m = kv(
        g,
        mat,
        Math.min(p[0], q[0]),
        Math.max(p[0], q[0]),
        y0,
        y1,
        Math.min(p[2], q[2]),
        Math.max(p[2], q[2]),
        { r: 0.002 },
      )
      const n = m.geometry.getAttribute('position').count
      const s: P3 = [(o.od + o.sirina / 2) / L, (o.parapet + o.visina / 2) / h, SLOJ[o.zid]]
      m.geometry.setAttribute('sloj', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => s).flat(), 3))
      m.castShadow = false
    }
    const [a, b, y] = [o.od, o.od + o.sirina, o.visina]
    dio(a + 0.004, b - 0.004, 0.006, y - 0.004, 0.012)
    dio(a - 0.07, a, 0, y + 0.07, 0.022)
    dio(b, b + 0.07, 0, y + 0.07, 0.022)
    dio(a, b, y, y + 0.07, 0.022)
  }
  // lajsna uz pod, prekinuta na vratima i niskim prozorima
  for (const zid of ['kuhinja', 'desni', 'naspram', 'lijevi'] as const) {
    const { t, L } = R[zid]
    g = zidovi[zid]
    let a = 0
    const rupe = [...vrata, ...prozori.filter((o) => o.parapet < 0.1)]
      .filter((o) => o.zid === zid)
      .sort((p, q) => p.od - q.od)
    for (const [b0, b1] of [...rupe.map((o) => [o.od - 0.07, o.od + o.sirina + 0.07]), [L, L]] as [number, number][]) {
      if (b0 - a > 0.02) {
        const [p, q] = [t(a, 0, 0), t(b0, 0.07, 0.012)]
        const m = kv(
          g,
          M.stolarija,
          Math.min(p[0], q[0]),
          Math.max(p[0], q[0]),
          0,
          0.07,
          Math.min(p[2], q[2]),
          Math.max(p[2], q[2]),
          { r: 0.002 },
        )
        const P = m.geometry.getAttribute('position')
        const s: number[] = []
        for (let i = 0; i < P.count; i++)
          s.push((zid === 'kuhinja' || zid === 'naspram' ? P.getX(i) : P.getZ(i)) / L, 0.05, SLOJ[zid])
        m.geometry.setAttribute('sloj', new THREE.Float32BufferAttribute(s, 3))
        m.castShadow = false
      }
      a = b1
    }
  }
  // kad kamera stoji iza zida, taj zid nestaje, a pod, plafon i susjedni zidovi se nastavljaju iza nje
  const DALJE = 6
  const OZN = 0.2
  for (const zid of ['kuhinja', 'desni', 'naspram', 'lijevi'] as const) {
    g = produzeci[zid]
    const poZ = zid === 'kuhinja' || zid === 'naspram'
    const [od, ka] = { kuhinja: [0, -DALJE], naspram: [d, d + DALJE], lijevi: [0, -DALJE], desni: [w, w + DALJE] }[
      zid
    ] as [number, number]
    const t = (p: number, y: number, e: number): P3 => (poZ ? [e, y, p] : [p, y, e])
    const S = poZ ? w : d
    /** Ploha okrenuta ka sredini sobe; svjetlo uzima sa ivice prave sobe. */
    const lik = (
      p: P3[],
      n: THREE.Vector3,
      mat: THREE.Material,
      ivica: (q: P3) => P3,
      uv?: (q: P3[]) => [number, number][],
    ) => {
      const [a, b, c] = p.slice(0, 3).map((q) => new THREE.Vector3(...q)) as [
        THREE.Vector3,
        THREE.Vector3,
        THREE.Vector3,
      ]
      const dobro = b.clone().sub(a).cross(c.clone().sub(a)).dot(n) > 0
      const q = dobro ? p : [...p].reverse()
      ravan(q, mat, q.map(ivica), uv?.(q))
    }
    const st = (v: number) => Math.min(1, Math.max(0, v))
    lik(
      [t(od, 0, 0), t(ka, 0, 0), t(ka, 0, S), t(od, 0, S)],
      new THREE.Vector3(0, 1, 0),
      M.pod,
      (q) => [st(q[0] / w), st(q[2] / d), SLOJ.pod + OZN],
      uvp,
    )
    lik([t(od, h, 0), t(ka, h, 0), t(ka, h, S), t(od, h, S)], new THREE.Vector3(0, -1, 0), M.plafon, (q) => [
      st(q[0] / w),
      st(q[2] / d),
      SLOJ.plafon + OZN,
    ])
    for (const e of [0, S]) {
      const sl = poZ ? (e ? SLOJ.desni : SLOJ.lijevi) : e ? SLOJ.naspram : SLOJ.kuhinja
      const n = poZ ? new THREE.Vector3(e ? -1 : 1, 0, 0) : new THREE.Vector3(0, 0, e ? -1 : 1)
      lik([t(od, 0, e), t(ka, 0, e), t(ka, h, e), t(od, h, e)], n, M.zid, (q) => [
        st(poZ ? q[2] / d : q[0] / w),
        q[1] / h,
        sl + OZN,
      ])
    }
  }
  return { g: sve, zidovi, produzeci }
}
