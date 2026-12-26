// Elementi jednog niza u njegovim mjerama: x nadesno, y uvis, z ka sobi. Sve što se otvara je zasebna pokretna grupa.

import * as THREE from 'three'
import { type Front, frontoviDonjeg, frontoviGornjeg, policeDonjeg, policeGornjeg } from '../kuhinja/fronte.ts'
import { redLadica } from '../kuhinja/ladice.ts'
import { jePloca, jeVisok, type Kuhinja } from '../kuhinja/model.ts'
import { kv, type Uv } from './geometrija.ts'
import type { Materijali } from './materijali.ts'
import { naPolici, posudje, sudoperaISlavina, ukrasi } from './oprema.ts'
import {
  DUB,
  DUB_G,
  dijeloviPloce,
  LIN,
  naZiduKraj,
  type Okvir,
  OSTRVO_IZA,
  PLOCA_D,
  uslovi,
  vrhKuhinje,
} from './prostor.ts'
import { kante, korpa, naOtvorenoj } from './unutra.ts'
import { napa, plocaZaKuvanje, rerna } from './uredjaji.ts'

export type Pokretno = {
  pokretno: true
  vrsta: 'ladica' | 'krilo' | 'poklopac' | 'podizno'
  /** Smjer krila: 1 kad je šarka lijevo. */
  smjer: number
  t: number
  cilj: number
  od: number
  v: number
  /** Koji element niza se otvara. */
  niz: number
  el: number
  gore: boolean
  sadrzaj: boolean
}
export type Gradnja = {
  g: THREE.Object3D
  M: Materijali
  k: Kuhinja
  o: Okvir
  niz: number
  vrh: number
  uv: Uv | null
  uvG: Uv | null
  uvP: Uv
  mat: THREE.Material
  matG: THREE.Material
  pokretni: THREE.Group[]
}

const F = 0.003
const uM = (mm: number[]) => mm.map((y) => y / 1000)
const D0 = 0.095
const D1 = 0.862
export const uvDrvo =
  (pom: number): Uv =>
  (p, n) =>
    Math.abs(n.x) > 0.7
      ? [(n.x < 0 ? -(0.6 - p.z) : 4.8 - p.z) / 4.2, p.y / 2.4]
      : Math.abs(n.y) > 0.7
        ? [(p.x + pom) / 4.2, (p.y - p.z + 0.6) / 2.4]
        : [(p.x + pom) / 4.2, p.y / 2.4]
export const uvKamen =
  (pom: number): Uv =>
  (p, n) =>
    n.z > 0.7 && p.z > 0.3
      ? [(p.x + pom) / 3.2, (0.05 - (0.92 - p.y)) / 1.8]
      : Math.abs(n.z) > 0.7
        ? [(p.x + pom) / 3.2, (0.67 + p.y - 0.92) / 1.8]
        : Math.abs(n.x) > 0.7
          ? [(p.x + pom + 0.92 - p.y) / 3.2, (0.67 - p.z) / 1.8]
          : [(p.x + pom) / 3.2, (0.67 - p.z) / 1.8]

export function pokretna(
  b: Gradnja,
  vrsta: Pokretno['vrsta'],
  el: number,
  gore: boolean,
  x: number,
  y: number,
  z: number,
  smjer = 1,
) {
  const l = new THREE.Group()
  l.position.set(x, y, z)
  const u: Pokretno = { pokretno: true, vrsta, smjer, t: 0, cilj: 0, od: 0, v: 0, niz: b.niz, el, gore, sadrzaj: false }
  l.userData = u
  l.userData.mjesto = l.position.clone()
  b.g.add(l)
  b.pokretni.push(l)
  return l
}

/** Lice fronta po izabranom obliku; x i y su u mjerama niza, a grupa može biti pomjerena. */
export function lice(
  b: Gradnja,
  gr: THREE.Object3D,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z: number,
  gore = false,
) {
  const p =
    gr === b.g ? new THREE.Vector3() : ((gr.userData.mjesto as THREE.Vector3 | undefined) ?? new THREE.Vector3())
  const mat = gore ? b.matG : b.mat
  const uv0 = gore ? b.uvG : b.uv
  const pom = new THREE.Vector3()
  const uv: Uv | null = uv0 ? (q, n) => uv0(pom.copy(q).add(p), n) : null
  const [a, c, e, f, d] = [x0 + F / 2 - p.x, x1 - F / 2 - p.x, y0 + F / 2 - p.y, y1 - F / 2 - p.y, z - p.z]
  const oblik = b.k.izbor.front
  const siroko = c - a > 0.2 && f - e > 0.12
  if (oblik === 'staklo' && gore && siroko) {
    const w = 0.022
    const okv = (q: number, r: number, s: number, t: number) =>
      kv(gr, b.M.bronza, q, r, s, t, d - 0.019, d, { r: 0.001 })
    okv(a, a + w, e, f)
    okv(c - w, c, e, f)
    okv(a + w, c - w, e, e + w)
    okv(a + w, c - w, f - w, f)
    kv(gr, b.M.dimljeno, a + w, c - w, e + w, f - w, d - 0.012, d - 0.007, { r: 0, sj: false })
    return
  }
  kv(gr, mat, a, c, e, f, d - 0.019, d, { r: 0.0011, uv })
  if (oblik === 'ramovani' && siroko) {
    const w = Math.min(0.062, (f - e) * 0.2)
    const r = (q: number, s: number, t: number, u: number) =>
      kv(gr, mat, q, s, t, u, d - 0.001, d + 0.009, { r: 0.0012, uv })
    r(a, a + w, e, f)
    r(c - w, c, e, f)
    r(a + w, c - w, e, e + w)
    r(a + w, c - w, f - w, f)
  }
  if (oblik === 'rebrasti' && siroko) {
    const n = Math.round((c - a) / 0.022)
    const w = (c - a) / n
    for (let i = 0; i < n; i++) {
      const G = new THREE.CylinderGeometry(w * 0.46, w * 0.46, f - e, 7, 1, true, -Math.PI / 2, Math.PI)
      G.scale(1, 1, 0.75)
      G.translate(a + (i + 0.5) * w, (e + f) / 2, d - 0.001)
      const N = G.toNonIndexed()
      if (uv) {
        const P = N.getAttribute('position')
        const T = N.getAttribute('uv') as THREE.BufferAttribute
        const [q, naprijed] = [new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]
        for (let j = 0; j < P.count; j++) T.setXY(j, ...uv(q.fromBufferAttribute(P, j), naprijed))
      }
      const o = new THREE.Mesh(N, mat)
      o.castShadow = o.receiveShadow = true
      gr.add(o)
    }
  }
}
/** Tanka šipka na dva nosača, vodoravna ili uspravna. */
export function rucka(b: Gradnja, gr: THREE.Object3D, a: number, c: number, y: number, z: number, uspravna = false) {
  if (b.k.izbor.rucka === 'zlijeb') return
  const p = (gr.userData.mjesto as THREE.Vector3 | undefined) ?? new THREE.Vector3()
  const m = b.k.izbor.rucka === 'crna' ? b.M.crnoMat : b.M.topao
  const d = z - p.z
  const deb = b.k.izbor.front === 'ramovani' ? 0.009 : b.k.izbor.front === 'rebrasti' ? 0.008 : 0
  const s = (t0: number, t1: number, h: number, v0: number, v1: number) => {
    const sr = (a + c) / 2 - p.x
    if (uspravna) kv(gr, m, sr - h, sr + h, y + t0 - p.y, y + t1 - p.y, d + v0, d + v1, { r: h > 0.0045 ? 0.002 : 0 })
    else kv(gr, m, sr + t0, sr + t1, y - h - p.y, y + h - p.y, d + v0, d + v1, { r: h > 0.0045 ? 0.002 : 0 })
  }
  const l = uspravna ? 0.22 : Math.min(0.3, (c - a) * 0.5)
  s(-l / 2, l / 2, 0.005, 0.024 + deb, 0.034 + deb)
  s(-l / 2 + 0.02, -l / 2 + 0.028, 0.004, 0, 0.026 + deb)
  s(l / 2 - 0.028, l / 2 - 0.02, 0.004, 0, 0.026 + deb)
}

/** Krilo vrata sa šarkom lijevo ili desno. */
export function krilo(
  b: Gradnja,
  el: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z: number,
  lijevaSarka: boolean,
  gore = false,
) {
  const l = pokretna(b, 'krilo', el, gore, lijevaSarka ? x0 : x1, y0, z - 0.019, lijevaSarka ? 1 : -1)
  lice(b, l, x0, x1, y0, y1, z, gore)
  if (x1 - x0 > 0.2) {
    const s = lijevaSarka ? x1 - 0.045 : x0 + 0.045
    const visoko = y1 - y0 > 0.9 && !gore
    rucka(b, l, s, s, gore ? y0 + 0.16 : visoko ? Math.min(y1 - 0.16, Math.max(y0 + 0.16, 1.05)) : y1 - 0.16, z, true)
  }
  return l
}
function vrata(
  b: Gradnja,
  el: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z: number,
  gore: boolean,
  lijevaSarka: boolean,
) {
  if (x1 - x0 > 0.605) {
    const s = (x0 + x1) / 2
    krilo(b, el, x0, s, y0, y1, z, true, gore)
    krilo(b, el, s, x1, y0, y1, z, false, gore)
  } else krilo(b, el, x0, x1, y0, y1, z, lijevaSarka, gore)
}

function ladica(
  b: Gradnja,
  el: number,
  a: number,
  c: number,
  y0: number,
  y1: number,
  sadrzaj: 'tanjiri' | 'serpe' | 'pribor' | null,
) {
  const l = pokretna(b, 'ladica', el, false, 0, 0, 0)
  lice(b, l, a, c, y0, y1, DUB)
  if (c - a > 0.2) rucka(b, l, a, c, y1 - 0.05, DUB)
  const u = new THREE.Group()
  u.visible = false
  u.userData.pokretno = true
  const { drvo, bronza } = b.M
  const [x0, x1, z0, z1] = [a + 0.021, c - 0.021, 0.075, 0.581]
  const dno = y0 + (y1 - y0 < 0.2 ? 0.02 : 0.045)
  const H = Math.min(0.18, y1 - y0 - (y1 - y0 < 0.2 ? 0.05 : 0.1))
  kv(u, drvo, x0, x1, dno, dno + 0.012, z0, z1, { r: 0 })
  kv(u, bronza, x0, x0 + 0.013, dno, dno + H, z0, z1)
  kv(u, bronza, x1 - 0.013, x1, dno, dno + H, z0, z1)
  kv(u, bronza, x0, x1, dno, dno + H, z0, z0 + 0.013)
  if (sadrzaj) posudje(u, b.M, sadrzaj, x0 + 0.013, x1 - 0.013, dno + 0.012, z0 + 0.013, z1)
  l.add(u)
  l.userData.unutra = u
  l.userData.sadrzaj = !!sadrzaj
}

/** Cijeli front koji se izvlači zajedno sa korpom ili kantama. */
function izvlacni(b: Gradnja, el: number, a: number, c: number, F_: Front[], unutra: (u: THREE.Group) => void) {
  const l = pokretna(b, 'ladica', el, false, 0, 0, 0)
  for (const f of F_) lice(b, l, a, c, f.y0 / 1000, f.y1 / 1000, DUB)
  const [prvi, drugi] = [F_[0], F_[1]]
  const y = drugi ? 1.05 : (prvi?.y1 ?? 0) / 1000 - (c - a > 0.25 ? 0.05 : 0.16)
  if (c - a > 0.25 && !drugi) rucka(b, l, a, c, y, DUB)
  else rucka(b, l, a, c, y, DUB, true)
  const u = new THREE.Group()
  u.visible = false
  u.userData.pokretno = true
  unutra(u)
  l.add(u)
  l.userData.unutra = u
}
/** Otvoreni element u boji frontova, sa policama na kojima nešto stoji. */
function otvoren(
  b: Gradnja,
  a: number,
  c: number,
  y0: number,
  y1: number,
  dub: number,
  police: number[],
  gore: boolean,
) {
  const T = 0.018
  const [m, uv] = gore ? [b.matG, b.uvG] : [b.mat, b.uv]
  kv(b.g, m, a + 0.001, a + T, y0, y1, 0.002, dub, { r: 0.001, uv })
  kv(b.g, m, c - T, c - 0.001, y0, y1, 0.002, dub, { r: 0.001, uv })
  kv(b.g, m, a + T, c - T, y0, y1, 0.002, 0.012, { r: 0, uv })
  const nivoi = [y0, ...police, y1 - T]
  for (const [i, y] of nivoi.entries()) {
    kv(b.g, m, a + T, c - T, y, y + T, 0.012, i && i < nivoi.length - 1 ? dub - 0.01 : dub, { r: 0.001, uv })
    const dalje = nivoi[i + 1]
    if (dalje !== undefined && dalje - y > 0.15)
      naOtvorenoj(b.g, b.M, a + T, c - T, y + T, i + (gore ? 1 : 0), Math.min(dub * 0.55, dub - 0.15), dalje - y - T)
  }
}

/** Trup od ploča, pa se kroz otvorena vrata vidi unutrašnjost. */
function trup(
  b: Gradnja,
  a: number,
  c: number,
  y0: number,
  y1: number,
  dub: number,
  police: number[],
  izaStakla = false,
) {
  const T = 0.018
  if (izaStakla) {
    vitrina(b, a, c, y0, y1, dub, police)
    return
  }
  const m = b.M.unutra
  kv(b.g, m, a + 0.001, a + T, y0, y1, 0.002, dub, { r: 0 })
  kv(b.g, m, c - T, c - 0.001, y0, y1, 0.002, dub, { r: 0 })
  kv(b.g, m, a + T, c - T, y0, y0 + T, 0.002, dub, { r: 0 })
  kv(b.g, m, a + T, c - T, y1 - T, y1, 0.002, dub, { r: 0 })
  kv(b.g, m, a + T, c - T, y0 + T, y1 - T, 0.002, 0.012, { r: 0 })
  for (const y of police) kv(b.g, m, a + T, c - T, y, y + T, 0.012, dub - 0.03, { r: 0 })
}

/** Viseći element iza stakla: svaki pregradak ima svoje posuđe i svjetlo ispod gornje ploče. */
function vitrina(b: Gradnja, a: number, c: number, y0: number, y1: number, dub: number, police: number[]) {
  const T = 0.018
  const nivoi = [y0, ...police, y1 - T]
  for (let i = 0; i < nivoi.length; i++) {
    const y = nivoi[i] as number
    kv(b.g, b.M.unutra, a + T, c - T, y, y + T, 0.002, i && i < nivoi.length - 1 ? dub - 0.03 : dub, { r: 0 })
    const gore = nivoi[i + 1]
    if (gore === undefined) break
    const uv: Uv = (p) => [0.5, Math.min(0.985, Math.max(0.015, (p.y - y) / (gore - y)))]
    kv(b.g, b.M.vitrina, a + 0.001, a + T, y, gore + T, 0.002, dub, { r: 0, uv })
    kv(b.g, b.M.vitrina, c - T, c - 0.001, y, gore + T, 0.002, dub, { r: 0, uv })
    kv(b.g, b.M.vitrina, a + T, c - T, y + T, gore, 0.002, 0.012, { r: 0, uv })
    if (b.k.izbor.led) kv(b.g, b.M.led, a + T, c - T, gore - 0.004, gore, 0.02, 0.03, { r: 0, sj: false })
    if (gore - y > 0.2) naPolici(b.g, b.M, a + T, c - T, y + T, i)
  }
}

export function napraviNiz(b: Gradnja) {
  const { g, M, o, vrh, k } = b
  const zlijeb = k.izbor.rucka === 'zlijeb'
  const uvB = b.uv
  const radna = M.radna(k.izbor.ploca)
  const obloga = M.obloga(k.izbor.obloga)
  const sirina = (e: { a: number; b: number }) => e.b - e.a
  const uUglu = (i: number) => o.donji.length > 1 && i === o.donji.length - 1

  // ---------- donji i visoki ----------
  for (const [i, e] of o.donji.entries()) {
    const { a, b: c, vrsta } = e
    if (vrsta === 'praznina') continue
    const u = uslovi(k, o, e, false)
    const F_ = frontoviDonjeg(vrsta, e.sirina, u)
    const lijevaSarka = u.sarkaLijevo
    if (jeVisok(vrsta)) {
      // između dva visoka bez ručki ide uspravan žlijeb
      const uzVisoki = (j: number) => zlijeb && o.donji[j] && jeVisok(o.donji[j]?.vrsta ?? '')
      const [p, q] = [a + (uzVisoki(i - 1) ? 0.015 : 0), c - (uzVisoki(i + 1) ? 0.015 : 0)]
      if (uzVisoki(i + 1)) kv(g, M.bronza, c - 0.017, c + 0.017, D0, vrh, 0.576, 0.586, { r: 0 })
      const sarka = lijevaSarka
      if (vrsta === 'rerna') {
        trup(b, a, c, 0.09, D1, 0.575, [0.45])
        kv(g, M.tamno, a + 0.02, c - 0.02, 0.87, 1.45, 0.002, 0.5, { r: 0 })
        trup(b, a, c, LIN + 0.01, vrh, 0.575, [1.9])
        vrata(b, e.i, p, q, D0, D1, DUB, false, sarka)
        rerna(b, e.i, p, q, D1 + 0.0025, 1.4565)
        vrata(b, e.i, p, q, 1.459, vrh, DUB, false, sarka)
      } else if (vrsta === 'izvlacna') {
        trup(b, a, c, 0.09, vrh, 0.575, [])
        izvlacni(b, e.i, p, q, F_, (g) => {
          for (let y = 0.14; y < vrh - 0.25; y += 0.38)
            korpa(g, M, a + 0.03, c - 0.03, y, 0.08, 0.57, y > 0.8 && y < 1.6)
        })
      } else {
        trup(b, a, c, 0.09, vrh, 0.575, uM(policeDonjeg(vrsta === 'metle' ? 'metle' : 'ostava', e.sirina, u.vrh)))
        vrata(b, e.i, p, q, D0, D1, DUB, false, sarka)
        vrata(b, e.i, p, q, D1, vrh, DUB, false, sarka)
      }
      continue
    }
    if (vrsta === 'popuna') {
      lice(b, g, a, c, D0, D1, DUB)
      kv(g, M.tamno, a, c, 0.09, 0.898, 0.002, 0.545, { r: 0 })
      continue
    }
    if (vrsta === 'ugaoni') {
      const desno = uUglu(i)
      trup(b, a, c, 0.09, 0.898, 0.545, [0.48])
      if (desno) krilo(b, e.i, a, c - DUB, D0, D1, DUB, true)
      else krilo(b, e.i, a + DUB, c, D0, D1, DUB, false)
      continue
    }
    if (vrsta === 'police') {
      // na ostrvu i na zidu isto: bez žlijeba, police do ivice fronta
      otvoren(b, a, c, 0.09, 0.898, DUB, uM(policeDonjeg(vrsta, e.sirina, u.vrh)), false)
      continue
    }
    trup(b, a, c, 0.09, 0.898, 0.545, vrsta === 'vrata' ? [0.48] : vrsta === 'ladica-vrata' ? [0.36, 0.665] : [])
    if (vrsta === 'flase' || vrsta === 'otpad') {
      izvlacni(b, e.i, a, c, F_, (g) => {
        if (vrsta === 'otpad') return kante(g, M, a + 0.03, c - 0.03, 0.125, 0.08, 0.57)
        for (const y of [0.13, 0.47]) korpa(g, M, a + 0.021, c - 0.021, y, 0.08, 0.57, true)
      })
      continue
    }
    if (vrsta === 'tri-ladice') {
      kv(g, M.bronza, a + 0.002, c - 0.002, 0.455, 0.505, 0.546, 0.566, { r: 0 })
      const u_ = [redLadica(e.sirina)[0] ?? null, null, 'pribor'] as const
      for (const [j, f] of F_.entries()) ladica(b, e.i, a, c, f.y0 / 1000, f.y1 / 1000, u_[j] ?? null)
      continue
    }
    if (vrsta === 'ladica-vrata') {
      kv(g, M.bronza, a + 0.002, c - 0.002, 0.655, 0.7, 0.546, 0.566, { r: 0 })
      const f = F_[F_.length - 1] as Front
      ladica(b, e.i, a, c, f.y0 / 1000, f.y1 / 1000, 'pribor')
      vrata(b, e.i, a, c, D0, (F_[0]?.y1 ?? 0) / 1000, DUB, false, lijevaSarka)
      continue
    }
    if (vrsta === 'ladice' || vrsta === 'ploca') {
      const [dolje, gore] = redLadica(Math.round(sirina(e) * 100))
      kv(g, M.bronza, a + 0.002, c - 0.002, 0.455, 0.505, 0.546, 0.566, { r: 0 })
      ladica(b, e.i, a, c, D0, 0.465, dolje ?? null)
      ladica(b, e.i, a, c, 0.495, D1, gore ?? null)
    } else if (vrsta === 'ploca-rerna') {
      const [p, q] = [(a + c) / 2 - 0.2975, (a + c) / 2 + 0.2975]
      if (p - a > 0.03) {
        lice(b, g, a, p, D0, D1, DUB)
        lice(b, g, q, c, D0, D1, DUB)
      }
      ladica(b, e.i, p, q, D0, 0.262, null)
      rerna(b, e.i, p, q, 0.265, D1)
    } else if (vrsta === 'masina') {
      const l = pokretna(b, 'poklopac', e.i, false, 0, D0, DUB - 0.019)
      lice(b, l, a, c, D0, D1, DUB)
      rucka(b, l, a, c, D1 - 0.05, DUB)
      kv(g, M.celik, a + 0.02, c - 0.02, 0.13, 0.84, 0.05, 0.53, { r: 0 })
    } else {
      // vidljiva keramička sudopera zauzima gornji dio lica
      const gore = vrsta === 'sudopera' && k.izbor.sudopera === 'keramicka' ? 0.655 : D1
      vrata(b, e.i, a, c, D0, gore, DUB, false, lijevaSarka)
    }
  }
  // drugo krilo ugaonog elementa stoji na ovom, bočnom nizu
  if (o.ugao) {
    const [a, c] = o.ugao === 'lijevo' ? [DUB, 0.9] : [o.duzina - 0.9, o.duzina - DUB]
    krilo(b, -1, a, c, D0, D1, DUB, o.ugao === 'desno')
    kv(g, M.tamno, a, c, 0.09, 0.898, 0.4, 0.545, { r: 0 })
  }

  // ---------- dijelovi radne ploče: neprekidni donji elementi ----------
  const dijelovi = dijeloviPloce(k, o)
  const nZid = (x: number) => naZiduKraj(o, x)
  const zadnje = o.ostrvo ? -OSTRVO_IZA : 0.0005
  for (const { a, b: c, lijevo: L, desno: R, od: pp0, do: pp1 } of dijelovi) {
    kv(g, M.bronza, a + (o.ostrvo ? 0.021 : 0), c - (o.ostrvo ? 0.021 : 0), 0, 0.092, 0.52, 0.535, { r: 0 })
    kv(g, M.bronza, a + (o.ostrvo ? 0.021 : 0), c - (o.ostrvo ? 0.021 : 0), 0.855, 0.899, 0.546, 0.566, { r: 0 })
    if (o.ostrvo) {
      kv(g, radna, a, c, 0.9, 0.92, zadnje, 0.622, { r: 0.0016, uv: b.uvP })
      kv(g, radna, a - 0.0205, a, 0, 0.92, zadnje, 0.622, { r: 0.0016, uv: b.uvP })
      kv(g, radna, c, c + 0.0205, 0, 0.92, zadnje, 0.622, { r: 0.0016, uv: b.uvP })
      const z = -OSTRVO_IZA + 0.29
      kv(g, M.tamno, a, c, 0.09, 0.898, z + 0.02, 0.02, { r: 0 })
      kv(g, M.bronza, a, c, 0, 0.09, z + 0.05, z + 0.065, { r: 0 })
      const n = Math.max(2, Math.round((c - a) / 0.62))
      const zg = new THREE.Group()
      zg.rotation.y = Math.PI
      zg.position.set(a + c, 0, 0)
      g.add(zg)
      const uv0 = b.uv
      const uvI: Uv | null = uv0 ? (p) => [(p.x + 1.45) / 4.2, 1 - p.y / 2.4] : null
      const s = { ...b, uv: uvI }
      for (let i = 0; i < n; i++) {
        const w = (c - a) / n
        lice(s, zg, a + i * w, a + (i + 1) * w, 0.092, 0.897, -z)
      }
    } else {
      const [x0, x1] = [a - (L ? 0.021 : 0.0), c + (R ? 0.021 : 0)]
      kv(g, radna, pp0, pp1, 0.9, 0.92, 0.0005, PLOCA_D, { r: 0.0016, uv: b.uvP })
      if (L) kv(g, b.mat, x0 + 0.002, a, 0, 0.9, 0.001, 0.6, { uv: uvB })
      if (R) kv(g, b.mat, c, x1 - 0.002, 0, 0.9, 0.001, 0.6, { uv: uvB })
      // bok uz bočni zid vidi samo kamera koja stoji iza tog zida
      if (!L && nZid(a) && !o.ugao) kv(g, b.mat, a, a + 0.002, 0, 0.9, 0.001, 0.6, { r: 0, uv: uvB })
      if (!R && nZid(c) && !o.ugao) kv(g, b.mat, c - 0.002, c, 0, 0.9, 0.001, 0.6, { r: 0, uv: uvB })
      // obloga od ploče do visećih; ispred prozora staje na njegov donji rub
      const o0 = o.ugao === 'lijevo' && a === DUB ? 0.0125 : x0
      const o1 = o.ugao === 'desno' && c === o.duzina - DUB ? o.duzina - 0.0125 : x1
      const uvO: Uv = k.izbor.obloga === 'plocice' ? (p) => [p.x / 0.6, (p.y - 0.9208) / 0.265] : b.uvP
      const rezovi = [
        o0,
        ...prozoriNiza(b)
          .flat()
          .filter((x) => x > o0 && x < o1),
        o1,
      ].sort((x, y) => x - y)
      for (let j = 0; j < rezovi.length - 1; j++) {
        const [r0, r1] = [rezovi[j] as number, rezovi[j + 1] as number]
        const s = (r0 + r1) / 2
        const p = prozoriNiza(b).findIndex(([u, v]) => s > u && s < v)
        const y = p >= 0 ? Math.min(LIN + 0.002, parapetNiza(b, p)) : LIN + 0.002
        if (y > 0.93 && r1 - r0 > 0.001) kv(g, obloga, r0, r1, 0.9208, y, 0.0005, 0.0125, { r: 0, uv: uvO })
      }
    }
  }

  // ---------- viseći ----------
  const staklo = k.izbor.front === 'staklo'
  for (const [i, e] of o.gornji.entries()) {
    const { a, b: c, vrsta } = e
    if (vrsta === 'praznina') continue
    const u = uslovi(k, o, e, true)
    const lijevaSarka = u.sarkaLijevo
    if (vrsta === 'police-gore') {
      otvoren(b, a, c, LIN + 0.002, vrh, DUB_G, uM(policeGornjeg(vrsta, u.vrh)), true)
      continue
    }
    if (vrsta === 'popuna') {
      lice(b, g, a, c, LIN, vrh, DUB_G, true)
      continue
    }
    if (vrsta === 'ugaoni') {
      const desno = i > 0 && i === o.gornji.length - 1
      trup(b, a, c, LIN + 0.002, vrh, 0.354, [1.78, 2.1], staklo)
      if (desno) krilo(b, e.i, a, c - DUB_G, LIN, vrh, DUB_G, true, true)
      else krilo(b, e.i, a + DUB_G, c, LIN, vrh, DUB_G, false, true)
      continue
    }
    trup(
      b,
      a,
      c,
      LIN + (vrsta === 'napa' ? 0.06 : 0.002),
      vrh,
      0.354,
      [1.78, 2.1].filter((y) => y < vrh - 0.15),
      staklo && c - a > 0.2,
    )
    if (vrsta === 'napa') {
      napa(b, a, c)
      vrata(b, e.i, a, c, LIN + 0.052, vrh, DUB_G, true, lijevaSarka)
    } else if (vrsta === 'podizna') {
      for (const f of frontoviGornjeg(vrsta, e.sirina, u)) {
        const [y0, y1] = [f.y0 / 1000, f.y1 / 1000]
        const l = pokretna(b, 'podizno', e.i, true, 0, y1, DUB_G - 0.019)
        lice(b, l, a, c, y0, y1, DUB_G, true)
        rucka(b, l, a, c, y0 + 0.05, DUB_G)
      }
    } else vrata(b, e.i, a, c, LIN, vrh, DUB_G, true, lijevaSarka)
  }
  if (o.ugaoGore) {
    const [a, c] = o.ugao === 'lijevo' ? [DUB_G, 0.9] : [o.duzina - 0.9, o.duzina - DUB_G]
    const s = o.ugao === 'lijevo'
    if (o.gornji.some((e) => e.vrsta !== 'praznina')) {
      krilo(b, -1, a, c, LIN, vrh, DUB_G, !s, true)
      kv(g, M.unutra, a, c, LIN + 0.002, vrh, 0.33, 0.354, { r: 0 })
    } else {
      krilo(b, -1, a, c, LIN, vrh, DUB_G, !s, true)
      trup(b, a, c, LIN + 0.002, vrh, 0.354, [])
    }
  }
  // bočne strane, svjetlo ispod visećih i maska do plafona
  const h = k.prostor.visina / 100
  const grupe: { a: number; b: number; visok: boolean }[] = []
  const uGrupu = (a: number, c: number, visok: boolean) => {
    const z = grupe[grupe.length - 1]
    if (z && z.visok === visok && Math.abs(z.b - a) < 1e-4) z.b = c
    else grupe.push({ a, b: c, visok })
  }
  const sve = [
    ...o.gornji.filter((e) => e.vrsta !== 'praznina').map((e) => ({ a: e.a, b: e.b, visok: false })),
    ...o.donji.filter((e) => jeVisok(e.vrsta)).map((e) => ({ a: e.a, b: e.b, visok: true })),
  ]
  if (o.ugaoGore)
    sve.push(
      o.ugao === 'lijevo'
        ? { a: DUB_G, b: 0.9, visok: false }
        : { a: o.duzina - 0.9, b: o.duzina - DUB_G, visok: false },
    )
  for (const e of sve.sort((x, y) => x.a - y.a)) uGrupu(e.a, e.b, e.visok)
  for (const { a, b: c, visok } of grupe) {
    const d = visok ? DUB : DUB_G
    const susjed = (x: number) =>
      grupe.some((q) => (Math.abs(q.a - x) < 1e-3 || Math.abs(q.b - x) < 1e-3) && !(q.a === a && q.b === c))
    const [mat, uv] = visok ? [b.mat, b.uv] : [b.matG, b.uvG]
    if (h - vrh > 0.03) kv(g, M.maska, a, c, vrh + 0.011, h, 0.001, d - 0.015, { r: 0.002 })
    kv(g, M.tamno, a, c, vrh, vrh + 0.012, 0.05, d - 0.04, { r: 0 })
    if (visok) {
      for (const [x, s] of [
        [a, -1],
        [c, 1],
      ] as const) {
        const naZidu = nZid(x) && !slobodanVisoki(b, x)
        if (naZidu) {
          kv(g, mat, Math.min(x, x - s * 0.002), Math.max(x, x - s * 0.002), 0, vrh, 0.001, 0.5995, { r: 0, uv })
          continue
        }
        const donja = uzRadnu(o, x)
        kv(g, mat, Math.min(x, x + s * 0.0185), Math.max(x, x + s * 0.0185), donja ? 0.9 : 0, vrh, 0.001, 0.5995, {
          r: 0,
          uv,
        })
      }
      kv(g, M.bronza, a, c, 0, 0.092, 0.52, 0.535, { r: 0 })
    } else {
      for (const [x, s] of [
        [a, -1],
        [c, 1],
      ] as const)
        if (
          !susjed(x) &&
          slobodanVisoki(b, x) &&
          !(o.ugaoGore && Math.abs(x - (o.ugao === 'lijevo' ? DUB_G : o.duzina - DUB_G)) < 1e-3)
        )
          kv(g, mat, Math.min(x, x + s * 0.0185), Math.max(x, x + s * 0.0185), LIN, vrh, 0.001, DUB_G, { uv })
      kv(g, M.bronza, a, c, LIN - 0.003, LIN + 0.001, 0.332, 0.352, { r: 0 })
      kv(g, M.keramika, a, c, LIN - 0.0125, LIN - 0.0032, 0.336, 0.35, { r: 0 })
      if (k.izbor.led) kv(g, M.led, a + 0.01, c - 0.01, LIN - 0.0128, LIN - 0.0122, 0.337, 0.349, { r: 0, sj: false })
    }
  }

  // ---------- oprema na ploči ----------
  for (const e of o.donji) {
    if (e.vrsta === 'sudopera') sudoperaISlavina(b, e.a, e.b)
    if (jePloca(e.vrsta)) plocaZaKuvanje(b, e.a, e.b)
  }
  if (!o.ostrvo)
    ukrasi(
      b,
      // u samom uglu ništa ne stoji
      dijelovi.map((d) => [
        o.ugao === 'lijevo' ? Math.max(0.9, d.a) : d.a,
        o.ugao === 'desno' ? Math.min(o.duzina - 0.9, d.b) : d.b,
      ]),
    )
}

const uzRadnu = (o: Okvir, x: number) =>
  o.donji.some(
    (e) => !jeVisok(e.vrsta) && e.vrsta !== 'praznina' && (Math.abs(e.a - x) < 1e-3 || Math.abs(e.b - x) < 1e-3),
  )
function slobodanVisoki(b: Gradnja, x: number) {
  const { o, k } = b
  const p = Math.abs(o.x[0]) > 0.5 ? o.o[0] + o.x[0] * x : o.o[2] + o.x[2] * x
  return p > 0.01 && p < (Math.abs(o.x[0]) > 0.5 ? k.prostor.sirina : k.prostor.dubina) / 100 - 0.01
}
const naNizu = (b: Gradnja) => {
  const m = b.o.niz.mjesto
  return b.k.otvori.filter((q) => q.vrsta === 'prozor' && q.zid === m)
}
export function prozoriNiza(b: Gradnja): [number, number][] {
  const { o } = b
  const poc = Math.abs(o.x[0]) > 0.5 ? o.o[0] : o.o[2]
  const s = Math.abs(o.x[0]) > 0.5 ? o.x[0] : o.x[2]
  return naNizu(b).map((q) => {
    const [a, c] = [(q.od / 100 - poc) * s, ((q.od + q.sirina) / 100 - poc) * s]
    return [Math.min(a, c), Math.max(a, c)]
  })
}
const parapetNiza = (b: Gradnja, i: number) => (naNizu(b)[i]?.parapet ?? 200) / 100

export function gradnjaZa(k: Kuhinja, o: Okvir, niz: number, M: Materijali, g: THREE.Object3D): Gradnja {
  const { boja, bojaGore } = k.izbor
  const pom = 4.2 - o.duzina + niz * 0.37
  return {
    g,
    M,
    k,
    o,
    niz,
    vrh: vrhKuhinje(k.prostor.visina),
    uv: M.drvenast(boja) ? uvDrvo(pom) : null,
    uvG: M.drvenast(bojaGore) ? uvDrvo(pom) : null,
    uvP: uvKamen(pom),
    mat: M.front(boja),
    matG: M.front(bojaGore),
    pokretni: [],
  }
}
