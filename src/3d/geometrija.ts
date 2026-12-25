// Osnovni oblici: kvadar sa sitno zaobljenim ivicama, okrugli predmet i cijev. Sve ide u mrežu sa oznakom niza za svjetlo.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type T3 = [number, number, number]
export type Uv = (p: THREE.Vector3, n: THREE.Vector3) => [number, number]
type Opcije = { r?: number; uv?: Uv | null; sj?: boolean }

export function kv(
  gr: THREE.Object3D,
  mat: THREE.Material,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  { r = 0.001, uv = null, sj = true }: Opcije = {},
) {
  const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0]
  const puno: THREE.BufferGeometry = r
    ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
    : new THREE.BoxGeometry(w, h, d)
  puno.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const g = puno.index ? puno.toNonIndexed() : puno
  if (uv) {
    const P = g.getAttribute('position')
    const N = g.getAttribute('normal')
    const T = g.getAttribute('uv') as THREE.BufferAttribute
    const [p, n, q] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
    for (let i = 0; i < P.count; i += 3) {
      n.set(0, 0, 0)
      for (let j = 0; j < 3; j++) n.add(q.fromBufferAttribute(N, i + j))
      n.normalize()
      for (let j = 0; j < 3; j++) {
        const t = uv(p.fromBufferAttribute(P, i + j), n)
        T.setXY(i + j, t[0], t[1])
      }
    }
  }
  return dodaj(gr, g, mat, sj)
}
export function dodaj(gr: THREE.Object3D, g: THREE.BufferGeometry, mat: THREE.Material, sj = true) {
  const o = new THREE.Mesh(g.index ? g.toNonIndexed() : g, mat)
  o.castShadow = o.receiveShadow = sj
  gr.add(o)
  return o
}

/** Profil sa glatkim prelazom kroz tačke. */
export function meko(p: [number, number][], k = 7): [number, number][] {
  const q = [p[0], ...p, p[p.length - 1]] as [number, number][]
  const r: [number, number][] = []
  const c = (a: number, b: number, d: number, e: number, t: number) =>
    0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3)
  for (let i = 1; i < q.length - 2; i++)
    for (let j = 0; j < k; j++) {
      const [a, b, d, e] = [q[i - 1], q[i], q[i + 1], q[i + 2]] as [number, number][] as [
        [number, number],
        [number, number],
        [number, number],
        [number, number],
      ]
      r.push([Math.max(0, c(a[0], b[0], d[0], e[0], j / k)), c(a[1], b[1], d[1], e[1], j / k)])
    }
  return [...r, p[p.length - 1] as [number, number]]
}
export function lat(
  gr: THREE.Object3D,
  mat: THREE.Material,
  prof: [number, number][],
  x: number,
  y: number,
  z: number,
  seg = 48,
) {
  const o = dodaj(
    gr,
    new THREE.LatheGeometry(
      prof.map((p) => new THREE.Vector2(...p)),
      seg,
    ),
    mat,
  )
  o.position.set(x, y, z)
  return o
}
export function cijev(gr: THREE.Object3D, mat: THREE.Material, T: T3[], r: number, seg = 40) {
  return dodaj(
    gr,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(T.map((t) => new THREE.Vector3(...t))), seg, r, 10),
    mat,
  )
}

/** Spoji sve mreže istog materijala u grupi, pa ih je za crtanje deset umjesto dvjesta; pokretne grupe ostaju svoje. */
export function spoji(g: THREE.Object3D, niz: number) {
  const po = new Map<string, { mat: THREE.Material; sj: boolean; g: THREE.BufferGeometry[] }>()
  g.updateMatrixWorld(true)
  const nazad = g.matrixWorld.clone().invert()
  const ukloni: THREE.Object3D[] = []
  const obidji = (o: THREE.Object3D) => {
    for (const d of o.children) {
      if (d.userData.pokretno) {
        spoji(d, niz)
        continue
      }
      if (d instanceof THREE.Mesh && d.material instanceof THREE.Material && !d.userData.posebno) {
        const q = d.geometry as THREE.BufferGeometry
        q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(nazad, d.matrixWorld))
        for (const a of Object.keys(q.attributes))
          if (a !== 'position' && a !== 'normal' && a !== 'uv') q.deleteAttribute(a)
        const k = `${d.material.uuid}|${d.castShadow}`
        const s = po.get(k) ?? { mat: d.material, sj: d.castShadow, g: [] as THREE.BufferGeometry[] }
        s.g.push(q)
        po.set(k, s)
        ukloni.push(d)
      }
      obidji(d)
    }
  }
  obidji(g)
  for (const d of ukloni) d.removeFromParent()
  for (const { mat, sj, g: sve } of po.values()) {
    const q = mergeGeometries(sve)
    for (const s of sve) s.dispose()
    if (!q) continue
    q.setAttribute('niz', new THREE.BufferAttribute(new Float32Array(q.getAttribute('position').count).fill(niz), 1))
    const o = new THREE.Mesh(q, mat)
    o.castShadow = o.receiveShadow = sj
    g.add(o)
  }
}
