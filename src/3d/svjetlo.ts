// Dnevno svjetlo prazne sobe proizvoljnih mjera, bez pripreme unaprijed: nebo i sunce kroz otvore, pa odbijanja od zidova.
// Koordinate: zid kuhinje je z = 0, x ide desno uz njega, y gore, z u sobu. Metri; boje su linearne.

export type Zid = 'kuhinja' | 'lijevi' | 'desni' | 'naspram'
export type Vektor = readonly [number, number, number]
/** od: rastojanje od početka zida (od x = 0, odnosno od zida kuhinje); polja: broj krila. */
export type Otvor = { zid: Zid; od: number; sirina: number; parapet: number; visina: number; polja: number }
export type Boje = { zid: Vektor; plafon: Vektor; pod: Vektor }
export type Soba = { w: number; d: number; h: number; otvori: Otvor[]; boje: Boje }
/** ka: pravac prema suncu; jacina: na ravni okrenutoj suncu. */
export type Sunce = { ka: Vektor; jacina: Vektor }
/** Nebo 64 × 32, tri boje po polju, prvi red je pravo naniže; sunce sa slike neba je izdvojeno. */
export type Nebo = { slika: ArrayLike<number>; sunce: Sunce }

const SIR = 64
const VIS = 32
const DEBLJINA = 0.3
const OKVIR = 0.06
const PRECKA = 0.035
const STAKLO_OD = 0.13
const STAKLO_DO = 0.21
/** Dvije površine stakla. */
const PROPUSTA: Vektor = [0.912, 0.937, 0.922]
const ODBIJANJA = 8
/** Dubina zida oko prozora dijeli se na toliko pojaseva: spolja je svjetlija. */
const POJASA = 4

type Ram = { o: Vektor; a: Vektor; n: Vektor; duzina: number }
const ramovi = (s: Soba): Record<Zid, Ram> => ({
  kuhinja: { o: [0, 0, 0], a: [1, 0, 0], n: [0, 0, 1], duzina: s.w },
  naspram: { o: [0, 0, s.d], a: [1, 0, 0], n: [0, 0, -1], duzina: s.w },
  lijevi: { o: [0, 0, 0], a: [0, 0, 1], n: [1, 0, 0], duzina: s.d },
  desni: { o: [s.w, 0, 0], a: [0, 0, 1], n: [-1, 0, 0], duzina: s.d },
})

/** Udio svjetla koji prolazi kroz otvor na mjestu (a, y) u ravni prozora: 0 na okviru i prečkama. */
function prolazi(o: Otvor, a: number, y: number): boolean {
  const u = a - o.od
  const v = y - o.parapet
  if (u < OKVIR || v < OKVIR || u > o.sirina - OKVIR || v > o.visina - OKVIR) return false
  for (let i = 1; i < o.polja; i++) if (Math.abs(u - (o.sirina * i) / o.polja) < PRECKA) return false
  return true
}
const uOtvoru = (o: Otvor, a: number, y: number) =>
  a > o.od && a < o.od + o.sirina && y > o.parapet && y < o.parapet + o.visina

/** Koliko svjetla stigne iz pravca v sa daljine r u tačku p: 1 kad ništa ne stoji na putu. */
export type Zaklon = (px: number, py: number, pz: number, vx: number, vy: number, vz: number, r: number) => number

export type Polje = { c: Vektor; n: Vektor; p: number; boja: Vektor }

/**
 * Izračuna svjetlo i vrati funkciju koja daje jačinu u tački p na površini okrenutoj ka n.
 * Glavno sunce ulazi samo preko odbijanja: direktno sunce sa sjenkom crta 3D uživo.
 */
export function izracunajSvjetlo(
  soba: Soba,
  nebo: Nebo,
  sunce: Sunce,
  gustina = 0.42,
  /** Boja onoga što stoji uz zid ili na podu na tom mjestu; null gdje je površina slobodna. */
  pokriveno: ((c: Vektor) => Vektor | null) | null = null,
  /** Šta stoji između površine sobe i prozora; bez toga zidovi iza ormara dobijaju svjetlo kojeg nema. */
  zaklonSobe: Zaklon | undefined = undefined,
) {
  const { w, d, h } = soba
  const R = ramovi(soba)
  const otvori = soba.otvori.map((o) => ({ o, r: R[o.zid] }))

  // ---------- prozori izdijeljeni na polja koja svijetle ----------
  const izvori: { x: number; y: number; z: number; k: number }[] = []
  for (const [k, { o, r }] of otvori.entries()) {
    const na = Math.max(8, Math.round(o.sirina / 0.14))
    const ny = Math.max(8, Math.round(o.visina / 0.14))
    for (let i = 0; i < na; i++)
      for (let j = 0; j < ny; j++) {
        const a = o.od + ((i + 0.5) / na) * o.sirina
        izvori.push({
          x: r.o[0] + r.a[0] * a,
          y: o.parapet + ((j + 0.5) / ny) * o.visina,
          z: r.o[2] + r.a[2] * a,
          k,
        })
      }
  }
  const povrsina = otvori.map(({ o }, k) => (o.sirina * o.visina) / izvori.filter((i) => i.k === k).length)

  /** Koliko svjetla prođe od tačke p u pravcu v (jedinični), kroz otvor k; udio 0–1 po debljini okvira. */
  const kroz = (px: number, py: number, pz: number, vx: number, vy: number, vz: number, k: number): number => {
    const { o, r } = otvori[k] as (typeof otvori)[number]
    const nv = -(vx * r.n[0] + vz * r.n[2])
    if (nv <= 1e-4) return 0
    const n0 = (px - r.o[0]) * r.n[0] + (pz - r.o[2]) * r.n[2]
    const a0 = (px - r.o[0]) * r.a[0] + (pz - r.o[2]) * r.a[2]
    const va = vx * r.a[0] + vz * r.a[2]
    for (const dub of [0, DEBLJINA]) {
      const t = (n0 + dub) / nv
      if (!uOtvoru(o, a0 + va * t, py + vy * t)) return 0
    }
    for (const dub of [STAKLO_OD, STAKLO_DO]) {
      const t = (n0 + dub) / nv
      if (!prolazi(o, a0 + va * t, py + vy * t)) return 0
    }
    return 1
  }

  const iznebo = (vx: number, vy: number, vz: number, b: number) => {
    const iu = Math.min(SIR - 1, Math.floor((Math.atan2(vz, vx) / (2 * Math.PI) + 0.5) * SIR))
    const iv = Math.min(VIS - 1, Math.floor((Math.asin(vy) / Math.PI + 0.5) * VIS))
    return nebo.slika[(iv * SIR + iu) * 3 + b] as number
  }

  // ---------- špaletne: strane otvora u debljini zida primaju nebo i sunce i odbijaju ih u sobu ----------
  // strana 0 je dno, 1 vrh, 2 početak, 3 kraj; vrijednost je sjaj (jačina × boja / π)
  const spaletne = otvori.map(({ o, r }) => {
    const sjaj = new Float64Array(4 * POJASA * 3)
    const K = 5
    for (let f = 0; f < 4; f++)
      for (let j = 0; j < POJASA; j++)
        for (let i = 0; i < K; i++) {
          const dub = ((j + 0.5) / POJASA) * DEBLJINA
          const t = (i + 0.5) / K
          const a = o.od + (f === 2 ? 0 : f === 3 ? o.sirina : t * o.sirina)
          const y = o.parapet + (f === 0 ? 0 : f === 1 ? o.visina : t * o.visina)
          const n: Vektor = f === 0 ? [0, 1, 0] : f === 1 ? [0, -1, 0] : f === 2 ? r.a : [-r.a[0], 0, -r.a[2]]
          const e = [0, 0, 0]
          const staklo = (va: number, vy: number, vn: number) =>
            [STAKLO_OD, STAKLO_DO].every(
              (s) => s <= dub || prolazi(o, a + (va * (s - dub)) / vn, y + (vy * (s - dub)) / vn),
            )
          // nebo kroz spoljnu ivicu otvora: jednaki koraci po uglu oko pravca ka spolja
          const M = 16
          for (let u = 0; u < M; u++)
            for (let v = 0; v < M; v++) {
              const ct = (u + 0.5) / M
              const st = Math.sqrt(1 - ct * ct)
              const fi = ((v + 0.5) / M) * 2 * Math.PI
              const [va, vy, vn] = [st * Math.cos(fi), st * Math.sin(fi), ct]
              const vx = r.a[0] * va - r.n[0] * vn
              const vz = r.a[2] * va - r.n[2] * vn
              const c = vx * n[0] + vy * n[1] + vz * n[2]
              const k = (DEBLJINA - dub) / vn
              if (c <= 0 || !uOtvoru(o, a + va * k, y + vy * k) || !staklo(va, vy, vn)) continue
              for (let b = 0; b < 3; b++) e[b] = (e[b] as number) + ((c * 2 * Math.PI) / M / M) * iznebo(vx, vy, vz, b)
            }
          for (const { ka, jacina } of [sunce, nebo.sunce]) {
            const vn = -(ka[0] * r.n[0] + ka[2] * r.n[2])
            const c = ka[0] * n[0] + ka[1] * n[1] + ka[2] * n[2]
            if (vn <= 1e-4 || c <= 0) continue
            const va = ka[0] * r.a[0] + ka[2] * r.a[2]
            const k = (DEBLJINA - dub) / vn
            if (uOtvoru(o, a + va * k, y + ka[1] * k) && staklo(va, ka[1], vn))
              for (let b = 0; b < 3; b++) e[b] = (e[b] as number) + c * (jacina[b] as number)
          }
          for (let b = 0; b < 3; b++) {
            const m = (f * POJASA + j) * 3 + b
            sjaj[m] = (sjaj[m] as number) + ((e[b] as number) * (soba.boje.zid[b] as number)) / Math.PI / K
          }
        }
    return sjaj
  })

  /** Koju špaletnu pogađa zrak koji uđe u otvor a ne izađe napolje: strana × pojas, ili -1. */
  const pogodak = (px: number, py: number, pz: number, vx: number, vy: number, vz: number, k: number): number => {
    const { o, r } = otvori[k] as (typeof otvori)[number]
    const nv = -(vx * r.n[0] + vz * r.n[2])
    if (nv <= 1e-4) return -1
    const n0 = (px - r.o[0]) * r.n[0] + (pz - r.o[2]) * r.n[2]
    const va = vx * r.a[0] + vz * r.a[2]
    const a = (px - r.o[0]) * r.a[0] + (pz - r.o[2]) * r.a[2] + (va * n0) / nv - o.od
    const y = py + (vy * n0) / nv - o.parapet
    const ta = va > 0 ? (o.sirina - a) / va : va < 0 ? -a / va : Number.POSITIVE_INFINITY
    const ty = vy > 0 ? (o.visina - y) / vy : vy < 0 ? -y / vy : Number.POSITIVE_INFINITY
    const dub = Math.min(ta, ty) * nv
    if (dub >= DEBLJINA || dub < 0) return -1
    // okvir zaklanja dio špaletne iza stakla
    for (const s of [STAKLO_OD, STAKLO_DO])
      if (s < dub && !prolazi(o, a + o.od + (va * s) / nv, y + o.parapet + (vy * s) / nv)) return -1
    const f = ty < ta ? (vy > 0 ? 1 : 0) : va > 0 ? 3 : 2
    return f * POJASA + Math.min(POJASA - 1, Math.floor((dub / DEBLJINA) * POJASA))
  }

  /** Direktno nebo u tački p na površini n, dodaje se na izlaz. */
  const saNeba = (p: Vektor, n: Vektor, izlaz: Float64Array, zaklon?: Zaklon) => {
    for (const q of izvori) {
      const dx = q.x - p[0]
      const dy = q.y - p[1]
      const dz = q.z - p[2]
      const r2 = dx * dx + dy * dy + dz * dz
      const r = Math.sqrt(r2)
      if (r < 1e-4) continue
      const vx = dx / r
      const vy = dy / r
      const vz = dz / r
      const c = vx * n[0] + vy * n[1] + vz * n[2]
      if (c <= 0) continue
      const m = R[(otvori[q.k] as (typeof otvori)[number]).o.zid].n
      const cz = -(vx * m[0] + vz * m[2])
      if (cz <= 0) continue
      const pov = povrsina[q.k] as number
      const g = ((c * cz * pov) / (r2 + pov / Math.PI)) * (zaklon ? zaklon(p[0], p[1], p[2], vx, vy, vz, r) : 1)
      if (kroz(p[0], p[1], p[2], vx, vy, vz, q.k)) {
        for (let b = 0; b < 3; b++)
          izlaz[b] = (izlaz[b] as number) + g * iznebo(vx, vy, vz, b) * (PROPUSTA[b] as number)
        continue
      }
      const m2 = pogodak(p[0], p[1], p[2], vx, vy, vz, q.k)
      if (m2 < 0) continue
      const sjaj = spaletne[q.k] as Float64Array
      for (let b = 0; b < 3; b++)
        izlaz[b] = (izlaz[b] as number) + g * (sjaj[m2 * 3 + b] as number) * (PROPUSTA[b] as number)
    }
  }
  const saSunca = (p: Vektor, n: Vektor, s: Sunce, izlaz: Float64Array, udio = 1) => {
    const [x, y, z] = s.ka
    const c = x * n[0] + y * n[1] + z * n[2]
    if (c <= 0) return
    for (let k = 0; k < otvori.length; k++) {
      const v = kroz(p[0], p[1], p[2], x, y, z, k)
      if (v)
        for (let b = 0; b < 3; b++)
          izlaz[b] = (izlaz[b] as number) + udio * c * (s.jacina[b] as number) * (PROPUSTA[b] as number)
    }
  }

  // ---------- zidovi, pod i plafon izdijeljeni na polja ----------
  const P: Polje[] = []
  const E: number[] = []
  const lice = (o: Vektor, a: Vektor, b: Vektor, n: Vektor, boja: Vektor, zid?: Zid) => {
    const da = Math.hypot(...a)
    const db = Math.hypot(...b)
    const na = Math.max(5, Math.round(da / gustina))
    const nb = Math.max(5, Math.round(db / gustina))
    const rupe = zid ? soba.otvori.filter((x) => x.zid === zid) : []
    for (let i = 0; i < na; i++)
      for (let j = 0; j < nb; j++) {
        const e = new Float64Array(3)
        const K = 5
        let puno = 0
        const tacka = (u: number, v: number): Vektor => [
          o[0] + a[0] * u + b[0] * v,
          o[1] + a[1] * u + b[1] * v,
          o[2] + a[2] * u + b[2] * v,
        ]
        // sunce ima oštru ivicu, pa se uzima prosjek više tačaka u polju
        // polje pod ormarom stoji umjesto njegovog fronta, pa ga ormar ne zaklanja
        const sredina = tacka((i + 0.5) / na, (j + 0.5) / nb)
        const zak = pokriveno?.(sredina) ? undefined : zaklonSobe
        for (let k = 0; k < K * K; k++) {
          const u = (i + ((k % K) + 0.5) / K) / na
          const v = (j + (Math.floor(k / K) + 0.5) / K) / nb
          if (rupe.some((x) => uOtvoru(x, u * da, v * db))) continue
          puno++
          const t = tacka(u, v)
          for (const x of [sunce, nebo.sunce]) {
            const s = new Float64Array(3)
            saSunca(t, n, x, s, 1 / (K * K))
            if (!s[0] || (zak && zak(t[0], t[1], t[2], x.ka[0], x.ka[1], x.ka[2], 1e3) < 1)) continue
            for (let b = 0; b < 3; b++) e[b] = (e[b] as number) + (s[b] as number)
          }
        }
        const c = sredina
        const g = new Float64Array(3)
        for (const [u, v] of [
          [0.25, 0.25],
          [0.75, 0.25],
          [0.25, 0.75],
          [0.75, 0.75],
        ] as const)
          saNeba(tacka((i + u) / na, (j + v) / nb), n, g, zak)
        const udio = puno / (K * K)
        const b0 = pokriveno?.(c) ?? boja
        P.push({ c, n, p: (da * db) / na / nb, boja: [b0[0] * udio, b0[1] * udio, b0[2] * udio] })
        // sunce je već uprosječeno preko cijelog polja, a boja nosi udio punog zida
        for (let q = 0; q < 3; q++) E.push((g[q] as number) / 4 + (udio ? (e[q] as number) / udio : 0))
      }
  }
  const { zid, plafon, pod } = soba.boje
  lice([0, 0, 0], [w, 0, 0], [0, 0, d], [0, 1, 0], pod)
  lice([0, h, 0], [w, 0, 0], [0, 0, d], [0, -1, 0], plafon)
  for (const z of ['kuhinja', 'naspram', 'lijevi', 'desni'] as const) {
    const r = R[z]
    lice(r.o, [r.a[0] * r.duzina, 0, r.a[2] * r.duzina], [0, h, 0], r.n, zid, z)
  }

  // ---------- odbijanja ----------
  const N = P.length
  const F = new Float32Array(N * N)
  for (let i = 0; i < N; i++) {
    const a = P[i] as Polje
    for (let j = 0; j < i; j++) {
      const b = P[j] as Polje
      const x = b.c[0] - a.c[0]
      const y = b.c[1] - a.c[1]
      const z = b.c[2] - a.c[2]
      const ca = x * a.n[0] + y * a.n[1] + z * a.n[2]
      const cb = -(x * b.n[0] + y * b.n[1] + z * b.n[2])
      if (ca <= 0 || cb <= 0) continue
      const r2 = x * x + y * y + z * z
      const g = (ca * cb) / r2 / (Math.PI * r2 + Math.min(a.p, b.p))
      F[i * N + j] = g * b.p
      F[j * N + i] = g * a.p
    }
  }
  // soba je zatvorena, pa je zbir udjela jednak 1
  for (let i = 0; i < N; i++) {
    let s = 0
    for (let j = 0; j < N; j++) s += F[i * N + j] as number
    if (s > 0) for (let j = 0; j < N; j++) F[i * N + j] = (F[i * N + j] as number) / s
  }
  const B = [0, 1, 2].map((q) => {
    let b = new Float32Array(N)
    for (let k = 0; k < ODBIJANJA; k++) {
      const m = new Float32Array(N)
      for (let i = 0; i < N; i++) {
        let s = E[i * 3 + q] as number
        for (let j = 0; j < N; j++) s += (F[i * N + j] as number) * (b[j] as number)
        m[i] = s * ((P[i] as Polje).boja[q] as number)
      }
      b = m
    }
    return b
  }) as [Float32Array, Float32Array, Float32Array]

  /** Jačina svjetla (E) u tački; bez direktnog glavnog sunca. */
  const jacina = (p: Vektor, n: Vektor, izlaz = new Float64Array(3), zaklon?: Zaklon) => {
    izlaz.fill(0)
    saNeba(p, n, izlaz, zaklon)
    const [sx, sy, sz] = nebo.sunce.ka
    saSunca(p, n, nebo.sunce, izlaz, zaklon ? zaklon(p[0], p[1], p[2], sx, sy, sz, 20) : 1)
    for (let j = 0; j < N; j++) {
      const b = P[j] as Polje
      const x = b.c[0] - p[0]
      const y = b.c[1] - p[1]
      const z = b.c[2] - p[2]
      const ca = x * n[0] + y * n[1] + z * n[2]
      const cb = -(x * b.n[0] + y * b.n[1] + z * b.n[2])
      if (ca <= 0 || cb <= 0) continue
      const r2 = x * x + y * y + z * z
      let g = ((ca * cb) / r2 / (Math.PI * r2 + b.p)) * b.p
      if (zaklon) {
        const r = Math.sqrt(r2)
        g *= zaklon(p[0], p[1], p[2], x / r, y / r, z / r, r)
      }
      for (let q = 0; q < 3; q++) izlaz[q] = (izlaz[q] as number) + g * ((B[q] as Float32Array)[j] as number)
    }
    return izlaz
  }
  return { jacina, polja: P, B }
}
