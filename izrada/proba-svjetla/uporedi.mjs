// Poredi src/3d/svjetlo.ts sa Blenderom za sobe iz sobe.json. node izrada/proba-svjetla/uporedi.mjs [soba]
import fs from 'node:fs'
import { izracunajSvjetlo } from '../../src/3d/svjetlo.ts'

const O = new URL('.', import.meta.url)
const citaj = (f) => fs.readFileSync(new URL(f, O))
const sobe = JSON.parse(citaj('sobe.json'))
const ns = JSON.parse(citaj('mjereno/nebo-sunce.json'))
const nb = citaj('mjereno/nebo.bin')
const nebo = {
  slika: Float32Array.from(new Float16Array(nb.buffer.slice(nb.byteOffset, nb.byteOffset + nb.length))),
  sunce: { ka: ns.ka, jacina: ns.E },
}
const l = Math.hypot(1, 0.52, 0.46)
const sunce = { ka: [-1 / l, 0.46 / l, 0.52 / l], jacina: [7, 7 * 0.86, 7 * 0.7] }
const boje = { zid: [0.735, 0.715, 0.68], plafon: [0.8, 0.79, 0.77], pod: [0.357, 0.258, 0.197] }
const RAV = { front: [0.6, 'z'], gore: [0.375, 'z'], zid: [0.013, 'z'], ploca: [0.92, 'y'], pod: [0.004, 'y'] }
const CILJ = { front: 8, gore: 8, zid: 8, ploca: 15, pod: 15 }

for (const [ime, s] of Object.entries(sobe).filter(([k]) => !process.argv[2] || k === process.argv[2])) {
  const t0 = performance.now()
  const r = izracunajSvjetlo({ ...s, boje }, nebo, sunce)
  const t1 = performance.now()
  console.log(`\n${ime} ${s.w} x ${s.d} m | polja ${r.polja.length} | račun ${(t1 - t0).toFixed(0)} ms`)
  for (const [rav, [poz, osa]] of Object.entries(RAV)) {
    const cita = (d) => {
      const b = citaj(`mjereno/${ime}-${rav}-${d}.f32`)
      return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
    }
    let a
    let sj
    try {
      a = cita('sve')
      sj = cita('sunce')
    } catch {
      console.log(rav.padEnd(6), 'nije izmjereno')
      continue
    }
    const vis = osa === 'z' ? s.h : s.d
    const W = 96
    const H = a.length / 3 / W
    // slika: 96 px pokriva veću stranu; red 0 je dno slike (najniža tačka, odnosno dalje od zida kuhinje)
    const m = Math.max(s.w, vis) / Math.max(W, H)
    const [gx, gy] = [16, Math.max(6, Math.round((16 * vis) / s.w))]
    const odst = []
    let zb = [0, 0]
    for (let i = 0; i < gx; i++)
      for (let j = 0; j < gy; j++) {
        const x0 = 0.04 + ((s.w - 0.08) * i) / gx
        const x1 = 0.04 + ((s.w - 0.08) * (i + 1)) / gx
        const y0 = 0.04 + ((vis - 0.08) * j) / gy
        const y1 = 0.04 + ((vis - 0.08) * (j + 1)) / gy
        const b = [0, 0, 0]
        let n = 0
        for (let px = 0; px < W; px++)
          for (let py = 0; py < H; py++) {
            const x = (px + 0.5 - W / 2) * m + s.w / 2
            const y = (py + 0.5 - H / 2) * m + vis / 2
            if (x < x0 || x >= x1 || y < y0 || y >= y1) continue
            n++
            for (let c = 0; c < 3; c++) b[c] += Math.max(0, a[(py * W + px) * 3 + c] - sj[(py * W + px) * 3 + c])
          }
        if (!n) continue
        const e = [0, 0, 0]
        const K = 4
        for (let k = 0; k < K * K; k++) {
          const x = x0 + ((x1 - x0) * ((k % K) + 0.5)) / K
          const y = y0 + ((y1 - y0) * (Math.floor(k / K) + 0.5)) / K
          const q = r.jacina(osa === 'z' ? [x, y, poz] : [x, poz, s.d - y], osa === 'z' ? [0, 0, 1] : [0, 1, 0])
          for (let c = 0; c < 3; c++) e[c] += q[c] / K / K
        }
        for (let c = 0; c < 3; c++) {
          odst.push(Math.abs(e[c] / (b[c] / n) - 1))
          zb = [zb[0] + e[c], zb[1] + b[c] / n]
        }
      }
    odst.sort((p, q) => p - q)
    const sr = odst[odst.length >> 1] * 100
    console.log(
      rav.padEnd(6),
      `odnos ${(zb[0] / zb[1]).toFixed(3)} | srednje ${sr.toFixed(1)}% | 90% do ${(odst[Math.floor(odst.length * 0.9)] * 100).toFixed(1)}% | cilj ${CILJ[rav]}%`,
      sr <= CILJ[rav] ? 'PROLAZI' : 'NE PROLAZI',
    )
  }
  const t2 = performance.now()
  // koliko traje izrada slojeva za 3D: pet ravni 43 x 25
  let n = 0
  for (const [poz, osa] of Object.values(RAV))
    for (let i = 0; i < 43; i++)
      for (let j = 0; j < 25; j++, n++) {
        const u = ((i + 0.5) / 43) * s.w
        const v = (j + 0.5) / 25
        r.jacina(osa === 'z' ? [u, v * s.h, poz] : [u, poz, v * s.d], osa === 'z' ? [0, 0, 1] : [0, 1, 0])
      }
  console.log(`slojevi: ${n} tačaka, ${(performance.now() - t2).toFixed(0)} ms`)
}
