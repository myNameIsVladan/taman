// Sudopere, slavina, posuđe u ladicama i nekoliko predmeta na radnoj ploči.
import * as THREE from 'three'
import { jePloca, jeVisok } from '../kuhinja/model.ts'
import { type Gradnja, prozoriNiza } from './elementi.ts'
import { cijev, dodaj, kv, lat, meko, type T3 } from './geometrija.ts'
import type { Materijali } from './materijali.ts'

/** Korito: ploča se ne siječe, nego se na nju spušta otvor čija se dubina računa po pravcu pogleda. */
const korito = (w: number, d: number, dub: number, svijetlo: boolean, M: Materijali) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.ShaderMaterial({
      uniforms: {
        v: { value: new THREE.Vector2(w / 2, d / 2) },
        H: { value: dub },
        C: { value: svijetlo ? new THREE.Vector3(0.42, 0.4, 0.37) : new THREE.Vector3(0.12, 0.106, 0.088) },
        noc: M.noc,
        jako: M.korito,
      },
      vertexShader:
        'varying vec3 p; varying vec3 k; void main(){ p=position; vec3 c=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; k=position-c; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; varying vec3 k; uniform vec2 v; uniform float H, noc, jako; uniform vec3 C;
        void main(){ vec3 d=normalize(k), a=vec3(p.xy,0.); vec2 m=(sign(d.xy)*v-a.xy)/d.xy; float t=min(min(m.x,m.y),-H/d.z); vec3 q=a+d*t;
          float s=exp(q.z*9.); vec3 c=C*(.10+.90*s); if(abs(m.x-t)<1e-5) c*=d.x>0.?1.15:.55;
          if(t<m.x-1e-5&&t<m.y-1e-5){ float o=min(min(v.x-abs(q.x),v.y-abs(q.y))/.10,1.); c=C*.37*(.45+.55*sqrt(max(o,0.))); c+=vec3(.05)*smoothstep(.021,.019,length(q.xy))*smoothstep(.012,.02,length(q.xy)); }
          gl_FragColor=vec4(c*jako*mix(1.,.5,noc),1.); }`,
    }),
  )
  m.rotation.x = -Math.PI / 2
  m.userData.posebno = true
  return m
}

export function sudoperaISlavina(b: Gradnja, a: number, c: number) {
  const { g, M, k } = b
  const vrsta = k.izbor.sudopera
  const x = (a + c) / 2
  const y = 0.9205
  const jedno = (x0: number, x1: number, z0: number, z1: number, svijetlo = false, yy = y) => {
    if (!svijetlo) kv(g, M.celik, x0, x1, yy - 0.0003, yy + 0.0006, z0, z1, { r: 0, sj: false })
    const m = korito(x1 - x0 - 0.012, z1 - z0 - 0.012, 0.2, svijetlo, M)
    m.position.set((x0 + x1) / 2, yy + 0.0009, (z0 + z1) / 2)
    g.add(m)
  }
  let zs = 0.066
  if (vrsta === 'keramicka') {
    const w = Math.min(0.76, c - a - 0.03)
    kv(g, M.keramika, x - w / 2, x + w / 2, 0.665, 0.9285, 0.115, 0.645, { r: 0.012 })
    jedno(x - w / 2 + 0.022, x + w / 2 - 0.022, 0.14, 0.62, true, 0.9285)
    zs = 0.06
  } else if (vrsta === 'dvostruka' && c - a >= 0.75) {
    const w = Math.min(0.76, c - a - 0.08)
    jedno(x - w / 2, x + 0.06, 0.135, 0.505)
    jedno(x + 0.09, x + w / 2, 0.135, 0.505)
  } else {
    const w = Math.min(0.54, c - a - 0.1)
    jedno(x - w / 2, x + w / 2, 0.135, 0.505)
  }
  const m = M.metalni(k.izbor.slavina)
  lat(
    g,
    m,
    [
      [0, 0],
      [0.026, 0],
      [0.026, 0.006],
      [0.019, 0.009],
      [0.019, 0.075],
      [0.0135, 0.08],
      [0.0135, 0.1],
      [0, 0.1],
    ],
    x,
    0.92,
    zs,
    32,
  )
  const T: T3[] = [
    [x, 1.0, zs],
    [x, 1.12, zs],
    [x, 1.21, zs],
    [x, 1.285, zs + 0.035],
    [x, 1.325, zs + 0.115],
    [x, 1.3, zs + 0.195],
    [x, 1.22, zs + 0.235],
    [x, 1.165, zs + 0.236],
  ]
  cijev(g, m, T, 0.0115, 64)
  cijev(
    g,
    m,
    [
      [x + 0.018, 0.968, zs],
      [x + 0.085, 0.986, zs],
    ],
    0.0055,
    4,
  )
}

const TANJIR: [number, number][] = [
  [0, 0.004],
  ...meko(
    [
      [0.07, 0.004],
      [0.115, 0.016],
      [0.128, 0.022],
      [0.1275, 0.0245],
      [0.114, 0.0195],
      [0.07, 0.008],
    ],
    4,
  ),
  [0, 0.008],
]
const CINIJA: [number, number][] = [
  [0, 0],
  ...meko(
    [
      [0.035, 0],
      [0.04, 0.005],
      [0.066, 0.03],
      [0.078, 0.055],
      [0.0765, 0.056],
      [0.062, 0.033],
      [0.035, 0.01],
    ],
    4,
  ),
  [0, 0.009],
]

export type Sadrzaj = 'tanjiri' | 'serpe' | 'pribor'
/** Koliko čega staje u ladicu te širine; isti broj se crta i ispisuje (FR-051). */
export function staje(
  vrsta: Sadrzaj,
  cm: number,
): { tanjiri?: number; cinije?: number; serpe?: number; pribor?: number } {
  if (vrsta === 'tanjiri') {
    const n = Math.floor((cm / 100 - 0.07) / 0.27)
    return { tanjiri: n * 6, cinije: n * 3 }
  }
  if (vrsta === 'serpe') return { serpe: Math.max(1, Math.floor((cm / 100 - 0.07) / 0.25)) }
  return { pribor: Math.max(1, Math.floor((cm / 100 - 0.06) / 0.08)) * 6 }
}
export function posudje(
  u: THREE.Object3D,
  M: Materijali,
  vrsta: Sadrzaj,
  x0: number,
  x1: number,
  y: number,
  z0: number,
  z1: number,
) {
  const w = x1 - x0
  const cm = Math.round((w + 0.068) * 100)
  if (vrsta === 'tanjiri') {
    const n = (staje('tanjiri', cm).tanjiri ?? 0) / 6
    const kor = w / Math.max(1, n)
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * kor
      const mat = i % 2 ? M.keramika2 : M.keramika
      for (let j = 0; j < 6; j++) lat(u, mat, TANJIR, x, y + j * 0.0085, z0 + 0.35, 40)
      for (let j = 0; j < 3; j++) lat(u, i % 2 ? M.keramika : M.keramika2, CINIJA, x, y + j * 0.016, z0 + 0.1, 32)
    }
  } else if (vrsta === 'serpe') {
    const n = staje('serpe', cm).serpe ?? 1
    const kor = w / n
    for (let i = 0; i < n; i++) {
      const r = Math.min(0.115, kor * 0.44) * (i % 2 ? 0.88 : 1)
      const h = i % 2 ? 0.13 : 0.105
      const x = x0 + (i + 0.5) * kor
      const m = i % 2 ? M.crnoMat : M.celik
      lat(
        u,
        m,
        [
          [0, 0],
          [r - 0.008, 0],
          [r, 0.008],
          [r, h],
          [r + 0.004, h + 0.003],
          [r - 0.004, h + 0.003],
          [r - 0.02, h + 0.014],
          [0, h + 0.02],
        ],
        x,
        y,
        z0 + 0.3,
        40,
      )
      lat(
        u,
        m,
        [
          [0, 0],
          [0.008, 0],
          [0.016, 0.016],
          [0.014, 0.022],
          [0, 0.024],
        ],
        x,
        y + h + 0.019,
        z0 + 0.3,
        20,
      )
    }
  } else {
    const n = (staje('pribor', cm).pribor ?? 6) / 6
    const kor = w / n
    for (let i = 0; i < n; i++) {
      if (i) kv(u, M.drvo, x0 + i * kor - 0.003, x0 + i * kor + 0.003, y, y + 0.05, z0 + 0.02, z1 - 0.01, { r: 0 })
      for (let j = 0; j < 3; j++) {
        const x = x0 + (i + 0.2 + j * 0.3) * kor
        kv(
          u,
          i % 2 ? M.topao : M.celik,
          x - 0.006,
          x + 0.006,
          y + 0.004,
          y + 0.008,
          z0 + 0.1,
          z0 + 0.3 + (j % 3) * 0.015,
          { r: 0.0018 },
        )
      }
    }
  }
}

const CASA: [number, number][] = [
  [0, 0],
  [0.03, 0],
  [0.036, 0.004],
  [0.04, 0.1],
  [0.038, 0.1],
  [0.033, 0.008],
  [0, 0.008],
]
// iza dimljenog stakla dovoljan je grub oblik; pun bi utrostručio broj trouglova
const TANJIR_POLICA: [number, number][] = [
  [0, 0.004],
  [0.07, 0.004],
  [0.128, 0.022],
  [0.126, 0.0245],
  [0.07, 0.008],
]
const CINIJA_POLICA: [number, number][] = [
  [0, 0],
  [0.038, 0],
  [0.066, 0.03],
  [0.078, 0.055],
  [0.062, 0.033],
]
/** Posuđe na polici iza stakla: tanjiri, činije i čaše, svaka polica drugačije. */
export function naPolici(g: THREE.Object3D, M: Materijali, a: number, c: number, y: number, red: number) {
  const n = Math.max(1, Math.floor((c - a - 0.04) / 0.27))
  const kor = (c - a) / n
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * kor
    const sta = (red + i) % 3
    if (sta === 0) for (let j = 0; j < 7; j++) lat(g, M.vitrinaPosudje, TANJIR_POLICA, x, y + j * 0.0085, 0.17, 24)
    else if (sta === 1) for (let j = 0; j < 4; j++) lat(g, M.vitrinaPosudje, CINIJA_POLICA, x, y + j * 0.016, 0.17, 20)
    else
      for (const [q, r] of [
        [-0.09, 0.2],
        [0, 0.2],
        [0.09, 0.2],
        [-0.045, 0.11],
        [0.045, 0.11],
      ] as const)
        lat(g, M.vitrinaPosudje, CASA, x + q, y, r, 12)
  }
}

/** Vaza sa grančicama, zdjela, daska i boca: samo gdje ima mjesta, nikad preko sudopere, ploče ni prozora. */
export function ukrasi(b: Gradnja, dijelovi: [number, number][]) {
  const { g, M, o } = b
  const y = 0.9202
  const zauzeto: [number, number][] = o.donji
    .filter((e) => e.vrsta === 'sudopera' || jePloca(e.vrsta))
    .map((e) => [e.a - 0.02, e.b + 0.02])
  const slobodno = (x: number, r: number, uza = false) =>
    dijelovi.some(([a, c]) => x - r > a + 0.03 && x + r < c - 0.03) &&
    !zauzeto.some(([a, c]) => x + r > a && x - r < c) &&
    !(uza && prozoriNiza(b).some(([a, c]) => x + r > a && x - r < c))
  const nadji = (r: number, od: number, korak: number, uza = false) => {
    for (let x = od; x > 0 && x < o.duzina; x += korak)
      if (slobodno(x, r, uza)) {
        zauzeto.push([x - r - 0.03, x + r + 0.03])
        return x
      }
    return null
  }
  const uVisoki = o.donji.find((e) => jeVisok(e.vrsta))
  const desno = !uVisoki || uVisoki.a > o.duzina / 2
  const krajD = desno ? (uVisoki?.a ?? o.duzina) : 0.001
  const smjer = desno ? -0.02 : 0.02
  const glavni = o.niz.mjesto === 0
  if (glavni) {
    const x = nadji(0.09, krajD + smjer * 7, smjer, true)
    if (x !== null) vaza(g, M, x, y)
    const z = nadji(0.14, krajD + smjer * 12, smjer)
    if (z !== null) zdjela(g, M, z, y)
  }
  const d = nadji(0.16, desno ? 0.2 : o.duzina - 0.2, -smjer, true)
  if (d !== null) {
    const m = lat(
      g,
      M.drvo,
      [
        [0, 0],
        [0.146, 0],
        [0.15, 0.004],
        [0.15, 0.016],
        [0.146, 0.02],
        [0, 0.02],
      ],
      d,
      y + 0.15,
      0.055,
      64,
    )
    m.rotation.x = (80 * Math.PI) / 180
  }
  const s = glavni ? nadji(0.035, desno ? 0.08 : o.duzina - 0.08, -smjer) : null
  if (s !== null)
    lat(
      g,
      M.boca,
      [
        [0, 0],
        [0.031, 0],
        [0.033, 0.004],
        [0.033, 0.15],
        [0.0315, 0.16],
        [0.028, 0.17],
        [0.02, 0.181],
        [0.0145, 0.192],
        [0.0125, 0.205],
        [0.012, 0.235],
        [0.0145, 0.237],
        [0.0145, 0.247],
        [0, 0.247],
      ],
      s,
      y,
      0.13,
    )
}

function zdjela(g: THREE.Object3D, M: Materijali, x: number, y: number) {
  lat(
    g,
    M.keramika2,
    [
      [0, 0],
      ...meko([
        [0.048, 0],
        [0.054, 0.006],
        [0.1, 0.035],
        [0.128, 0.072],
        [0.1265, 0.0745],
        [0.124, 0.072],
        [0.096, 0.04],
        [0.05, 0.016],
      ]),
      [0, 0.014],
    ],
    x,
    y,
    0.27,
    64,
  )
  for (const [a, b, h] of [
    [-0.04, 0.012, 0.052],
    [0.036, 0.034, 0.052],
    [0.012, -0.042, 0.054],
    [0, 0.008, 0.098],
  ] as const) {
    const q = lat(
      g,
      M.limun,
      meko(
        [
          [0, -0.04],
          [0.005, -0.039],
          [0.012, -0.033],
          [0.024, -0.02],
          [0.029, 0],
          [0.024, 0.02],
          [0.012, 0.033],
          [0.006, 0.04],
          [0, 0.042],
        ],
        4,
      ),
      x + a,
      y + h,
      0.27 + b,
      24,
    )
    q.rotation.set(1.3 + a * 9, b * 20, a * 30)
  }
}

function vaza(g: THREE.Object3D, M: Materijali, x: number, y: number) {
  lat(
    g,
    M.keramika,
    [
      [0, 0],
      ...meko([
        [0.04, 0],
        [0.05, 0.004],
        [0.066, 0.03],
        [0.075, 0.075],
        [0.066, 0.122],
        [0.04, 0.157],
        [0.027, 0.18],
        [0.0285, 0.203],
        [0.0275, 0.206],
        [0.0255, 0.203],
        [0.024, 0.18],
        [0.03, 0.158],
      ]),
    ],
    x,
    y,
    0.21,
    64,
  )
  let s = 3
  const r = (a: number, b: number) => {
    s = (s * 16807) % 2147483647
    return a + (b - a) * (s / 2147483647)
  }
  const V = (t: T3) => new THREE.Vector3(...t)
  const L: THREE.Vector3[] = []
  for (let i = 0; i < 7; i++) {
    const a = (2 * Math.PI * i) / 7 + r(-0.4, 0.4)
    const h = r(0.3, 0.5)
    const n = r(0.1, 0.26)
    const T: T3[] = []
    for (let j = 0; j < 7; j++) {
      const t = j / 6
      // grane ne ulaze u zid ni u viseće
      T.push([
        x + Math.cos(a) * n * t ** 1.5,
        y + 0.17 + h * t - 0.06 * t * t,
        Math.max(0.03, 0.21 + Math.sin(a) * n * t ** 1.5),
      ])
    }
    cijev(g, M.drvo, T, 0.0016, 16)
    for (let j = 0; j < 26; j++) {
      const t = r(0.28, 1) * 6
      const k = Math.min(5, Math.floor(t))
      const [p0, p1] = [V(T[k] as T3), V(T[k + 1] as T3)]
      const P = p0.clone().lerp(p1, t - k)
      const sm = p1.clone().sub(p0).normalize()
      const f = r(0, 6.28)
      const d = sm
        .clone()
        .cross(new THREE.Vector3(Math.cos(f), 0.3, Math.sin(f)))
        .normalize()
        .addScaledVector(sm, 0.55)
        .normalize()
      const w = d
        .clone()
        .cross(new THREE.Vector3(r(-1, 1), 1, r(-1, 1)))
        .normalize()
      const l = r(0.035, 0.058)
      const W = l * 0.11
      const na = (u: number, v: number) =>
        P.clone()
          .addScaledVector(d, l * u)
          .addScaledVector(w, W * v)
      const [B1, B2, C1, C2, E] = [na(0.35, 1), na(0.35, -1), na(0.7, 0.85), na(0.7, -0.85), na(1, 0)]
      L.push(P, B1, B2, B1, C1, C2, B1.clone(), C2.clone(), B2.clone(), C1.clone(), E, C2.clone())
    }
  }
  const G = new THREE.BufferGeometry().setFromPoints(L)
  G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(L.length * 2), 2))
  G.computeVertexNormals()
  dodaj(g, G, M.list)
}
