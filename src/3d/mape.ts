// Svjetlo u slojevima koje čita sjenčenje: po šest površina sobe i po sedam ravni za svaki niz, sa zaklanjanjem od elemenata.
import type { Kutija, Okvir } from './prostor.ts'
import { DUB, OSTRVO_IZA, PLOCA_V, uSobu } from './prostor.ts'
import { izracunajSvjetlo, type Nebo, type Soba, type Sunce, type Vektor, type Zaklon } from './svjetlo.ts'

export const RAVNI = ['front', 'gore', 'zid', 'ploca', 'lijevo', 'desno', 'iza'] as const
export const MN = { w: 48, h: 16 }
export const MS = { w: 40, h: 24 }
/** Dokle ravni niza idu uvis i u dubinu. */
export const RAV = { visina: 2.6, zid0: PLOCA_V, zid1: 1.46, v0: -OSTRVO_IZA - 0.02, v1: DUB + 0.05 }

export type ZahtjevMapa = {
  soba: Soba
  nebo: Nebo
  sunce: Sunce
  okviri: Pick<Okvir, 'o' | 'x' | 'n' | 'duzina' | 'ostrvo'>[]
  kutije: Kutija[]
  /** Prosječna boja frontova: ormari upijaju svjetlo koje bi zid vratio. */
  boja: Vektor
}
export type Mape = { nizovi: Uint16Array; soba: Uint16Array; prosjek: number; boja: Vektor; ms: number }

/** Zaklonjeno svjetlo nije crno: elementi ga dijelom odbiju nazad. */
const ODBIJE = 0.14
/** Daleki zidovi i plafon vide osvijetljene frontove, pa gube manje; pod uz elemente je između. */
const ODBIJE_ZID = 0.74
const ODBIJE_PLAFON = 1
const ODBIJE_POD = 0.3
const ODBIJE_OBLOGA = 0.24
/** Prvo svjetlo na zidovima i podu; podešeno prema renderu L, U i paralelne kuhinje (testovi/boje). */
const ODBIJE_SOBA = 0.35

export function zaklonOd(kutije: Kutija[], odbije = ODBIJE): Zaklon {
  return (px, py, pz, vx, vy, vz, r) => {
    const ix = 1 / (vx || 1e-9)
    const iy = 1 / (vy || 1e-9)
    const iz = 1 / (vz || 1e-9)
    for (const k of kutije) {
      let a = (k[0] - px) * ix
      let b = (k[1] - px) * ix
      let t0 = Math.min(a, b)
      let t1 = Math.max(a, b)
      a = (k[2] - py) * iy
      b = (k[3] - py) * iy
      t0 = Math.max(t0, Math.min(a, b))
      t1 = Math.min(t1, Math.max(a, b))
      if (t0 > t1) continue
      a = (k[4] - pz) * iz
      b = (k[5] - pz) * iz
      t0 = Math.max(t0, Math.min(a, b))
      t1 = Math.min(t1, Math.max(a, b))
      if (t1 > Math.max(t0, 0.002) && t0 < r - 0.02) return odbije
    }
    return 1
  }
}

const F32 = new Float32Array(1)
const U32 = new Uint32Array(F32.buffer)
export const pola = (v: number) => {
  F32[0] = Math.min(65000, Math.max(0, v))
  const x = U32[0] as number
  const e = ((x >> 23) & 0xff) - 112
  if (e <= 0) return 0
  return (e << 10) | ((x >> 13) & 0x3ff)
}

type Ploha = { tacka: (u: number, v: number) => Vektor; n: Vektor; gw: number; gh: number }

/** Izračuna mrežu tačaka, popuni one unutar elemenata iz susjednih, pa razvuče na veličinu sloja. */
function sloj(
  p: Ploha,
  jacina: ReturnType<typeof izracunajSvjetlo>['jacina'],
  zaklon: Zaklon,
  kutije: Kutija[],
  W: number,
  H: number,
  izlaz: Uint16Array,
  mjesto: number,
) {
  const { gw, gh } = p
  const m = new Float32Array(gw * gh * 3)
  const ima = new Uint8Array(gw * gh)
  const e = new Float64Array(3)
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const c = p.tacka((i + 0.5) / gw, (j + 0.5) / gh)
      if (kutije.some((k) => c[0] > k[0] && c[0] < k[1] && c[1] > k[2] && c[1] < k[3] && c[2] > k[4] && c[2] < k[5]))
        continue
      jacina(c, p.n, e, zaklon)
      ima[j * gw + i] = 1
      for (let q = 0; q < 3; q++) m[(j * gw + i) * 3 + q] = e[q] as number
    }
  for (let krug = 0; krug < Math.max(gw, gh) && ima.includes(0); krug++) {
    const bilo = ima.slice()
    if (!bilo.includes(1)) break
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        if (bilo[j * gw + i]) continue
        let n = 0
        const s = [0, 0, 0]
        for (const [a, b] of [
          [i - 1, j],
          [i + 1, j],
          [i, j - 1],
          [i, j + 1],
        ] as const) {
          if (a < 0 || b < 0 || a >= gw || b >= gh || !bilo[b * gw + a]) continue
          n++
          for (let q = 0; q < 3; q++) s[q] = (s[q] as number) + (m[(b * gw + a) * 3 + q] as number)
        }
        if (!n) continue
        ima[j * gw + i] = 1
        for (let q = 0; q < 3; q++) m[(j * gw + i) * 3 + q] = (s[q] as number) / n
      }
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const a = Math.min(gw - 1, Math.max(0, ((x + 0.5) / W) * gw - 0.5))
      const b = Math.min(gh - 1, Math.max(0, ((y + 0.5) / H) * gh - 0.5))
      const i = Math.min(gw - 2, Math.floor(a))
      const j = Math.min(gh - 2, Math.floor(b))
      const [fa, fb] = [a - i, b - j]
      const o = (mjesto + y * W + x) * 4
      for (let q = 0; q < 3; q++) {
        const g = (c: number, d: number) => m[(d * gw + c) * 3 + q] as number
        izlaz[o + q] = pola(
          (g(i, j) * (1 - fa) + g(i + 1, j) * fa) * (1 - fb) + (g(i, j + 1) * (1 - fa) + g(i + 1, j + 1) * fa) * fb,
        )
      }
      izlaz[o + 3] = 15360
    }
}

export function izracunajMape(z: ZahtjevMapa): Mape {
  const t0 = performance.now()
  const { w, d, h } = z.soba
  // dio svjetla se između elemenata i zida ipak vrati, pa boja nije sasvim boja fronta
  const upija = z.boja.map((v, q) => v * 0.65 + (z.soba.boje.zid[q] as number) * 0.35) as unknown as Vektor
  const pokriveno = (c: Vektor) => {
    // malo ispred zida i iznad poda, da se uhvate i elementi čija su leđa na samoj ravni
    const p = [c[0], c[1], c[2]].map((v, q) => Math.min(Math.max(v, 0.05), ([w, h, d][q] as number) - 0.05)) as [
      number,
      number,
      number,
    ]
    return z.kutije.some((k) => p[0] > k[0] && p[0] < k[1] && p[1] > k[2] && p[1] < k[3] && p[2] > k[4] && p[2] < k[5])
      ? upija
      : null
  }
  const r = izracunajSvjetlo(
    z.soba,
    z.nebo,
    z.sunce,
    Math.max(0.42, Math.sqrt((w * d + (w + d) * h) / 260)),
    pokriveno,
    zaklonOd(z.kutije, ODBIJE_SOBA),
  )
  const zaklon = zaklonOd(z.kutije)
  const zaklonObloge = zaklonOd(z.kutije, ODBIJE_OBLOGA)
  const zaklonPoda = zaklonOd(z.kutije, ODBIJE_POD)
  const zaklonPlafona = zaklonOd(z.kutije, ODBIJE_PLAFON)
  const zaklonZida = zaklonOd(z.kutije, ODBIJE_ZID)
  const ploheSobe: Ploha[] = [
    { tacka: (u, v) => [u * w, 0.004, v * d], n: [0, 1, 0], gw: 22, gh: 22 },
    { tacka: (u, v) => [u * w, h - 0.004, v * d], n: [0, -1, 0], gw: 10, gh: 10 },
    { tacka: (u, v) => [u * w, v * h, 0.004], n: [0, 0, 1], gw: 20, gh: 12 },
    { tacka: (u, v) => [w - 0.004, v * h, u * d], n: [-1, 0, 0], gw: 20, gh: 12 },
    { tacka: (u, v) => [u * w, v * h, d - 0.004], n: [0, 0, -1], gw: 14, gh: 9 },
    { tacka: (u, v) => [0.004, v * h, u * d], n: [1, 0, 0], gw: 20, gh: 12 },
  ]
  const soba = new Uint16Array(MS.w * MS.h * 6 * 4)
  for (const [i, p] of ploheSobe.entries())
    sloj(
      p,
      r.jacina,
      i === 0 ? zaklonPoda : i === 1 ? zaklonPlafona : zaklonZida,
      z.kutije,
      MS.w,
      MS.h,
      soba,
      i * MS.w * MS.h,
    )

  const nizovi = new Uint16Array(MN.w * MN.h * RAVNI.length * Math.max(1, z.okviri.length) * 4)
  for (const [i, o] of z.okviri.entries()) {
    const g = Math.max(8, Math.round(o.duzina / 0.16))
    const L = o.duzina
    const minus = (a: Vektor): Vektor => [-a[0], 0, -a[2]]
    const dub = (v: number) => RAV.v0 + v * (RAV.v1 - RAV.v0)
    const plohe: (Ploha | null)[] = [
      { tacka: (u, v) => uSobu(o, u * L, v * RAV.visina, DUB + 0.008), n: o.n, gw: g, gh: 10 },
      o.ostrvo ? null : { tacka: (u, v) => uSobu(o, u * L, v * RAV.visina, 0.383), n: o.n, gw: g, gh: 12 },
      o.ostrvo
        ? null
        : { tacka: (u, v) => uSobu(o, u * L, RAV.zid0 + v * (RAV.zid1 - RAV.zid0), 0.016), n: o.n, gw: g, gh: 7 },
      { tacka: (u, v) => uSobu(o, u * L, PLOCA_V + 0.006, dub(v)), n: [0, 1, 0], gw: g, gh: 14 },
      { tacka: (u, v) => uSobu(o, -0.03, v * RAV.visina, dub(u)), n: minus(o.x), gw: 6, gh: 8 },
      { tacka: (u, v) => uSobu(o, L + 0.03, v * RAV.visina, dub(u)), n: o.x, gw: 6, gh: 8 },
      o.ostrvo
        ? { tacka: (u, v) => uSobu(o, u * L, v * RAV.visina, -OSTRVO_IZA - 0.01), n: minus(o.n), gw: g, gh: 8 }
        : null,
    ]
    for (const [j, p] of plohe.entries())
      if (p)
        sloj(
          p,
          r.jacina,
          j === 2 ? zaklonObloge : zaklon,
          z.kutije,
          MN.w,
          MN.h,
          nizovi,
          (i * RAVNI.length + j) * MN.w * MN.h,
        )
    // ostrvo nema zid iza sebe: sadržaj otvorenih ladica dobija svjetlo prednje strane
    const N = MN.w * MN.h * 4
    // bok uz sam zid nema svoje svjetlo: računa se kao prednja strana na tom kraju
    const red = i * RAVNI.length
    for (const j of [4, 5]) {
      const c = uSobu(o, j === 4 ? -0.03 : L + 0.03, 1, 0.3)
      if (c[0] > 0.01 && c[0] < w - 0.01 && c[2] > 0.01 && c[2] < d - 0.01) continue
      for (let y = 0; y < MN.h; y++) {
        const iz = (red * MN.w * MN.h + y * MN.w + (j === 4 ? 1 : MN.w - 2)) * 4
        for (let x = 0; x < MN.w; x++) nizovi.copyWithin(((red + j) * MN.w * MN.h + y * MN.w + x) * 4, iz, iz + 4)
      }
    }
    if (o.ostrvo)
      for (const j of [1, 2])
        nizovi.copyWithin((i * RAVNI.length + j) * N, i * RAVNI.length * N, (i * RAVNI.length + 1) * N)
  }
  // koliko je svjetla na frontovima i koje je boje; po tome se bira ekspozicija, kao kad se fotografiše
  const jakost: number[] = []
  const zbir = [0, 0, 0]
  const e = new Float64Array(3)
  for (const o of z.okviri)
    for (let i = 0; i < 6; i++)
      for (const y of [0.35, 0.75, 1.3, 1.9]) {
        r.jacina(uSobu(o, ((i + 0.5) / 6) * o.duzina, y, DUB + 0.01), o.n, e, zaklon)
        jakost.push(e[1] as number)
        for (let q = 0; q < 3; q++) zbir[q] = (zbir[q] as number) + (e[q] as number)
      }
  jakost.sort((a, b) => a - b)
  const g = Math.max(1e-4, zbir[1] as number)
  return {
    nizovi,
    soba,
    prosjek: Math.max(0.002, jakost[Math.floor(jakost.length * 0.35)] ?? 1),
    boja: [(zbir[0] as number) / g, 1, (zbir[2] as number) / g],
    ms: performance.now() - t0,
  }
}

/** Nebo zaokrenuto oko uspravne ose zajedno sa glavnim suncem; međusobni ugao im ostaje kao u odobrenoj sobi. */
export function okreniNebo(n: Nebo, ka: Vektor): Nebo {
  const S = 64
  const ugao = Math.atan2(ka[2], ka[0]) - Math.atan2(0.52, -1)
  const k = ((Math.round((ugao / (2 * Math.PI)) * S) % S) + S) % S
  const u = (k / S) * 2 * Math.PI
  const slika = new Float32Array(n.slika.length)
  for (let r = 0; r < n.slika.length / 3 / S; r++)
    for (let i = 0; i < S; i++)
      for (let q = 0; q < 3; q++) slika[(r * S + ((i + k) % S)) * 3 + q] = n.slika[(r * S + i) * 3 + q] as number
  const [x, y, z] = n.sunce.ka
  return {
    slika,
    sunce: { ka: [x * Math.cos(u) - z * Math.sin(u), y, x * Math.sin(u) + z * Math.cos(u)], jacina: n.sunce.jacina },
  }
}
