// Uređaji bez marke u tri klase. Razlika je u onome što se stvarno vidi: ručka, dugmad, staklo i veličina.
import type { Gradnja } from './elementi.ts'
import { pokretna } from './elementi.ts'
import { kv, lat } from './geometrija.ts'
import { DUB, DUB_G, LIN } from './prostor.ts'

export function rerna(b: Gradnja, el: number, a: number, c: number, y0: number, y1: number) {
  const { M, g } = b
  const klasa = b.k.uredjaji.klasa
  const T = 0.105
  // unutrašnjost iza vrata
  kv(g, M.crnoMat, a + 0.03, c - 0.03, y0 + 0.02, y1 - T, 0.05, 0.06, { r: 0 })
  kv(g, M.crnoMat, a + 0.012, a + 0.03, y0 + 0.004, y1 - T, 0.05, 0.575, { r: 0 })
  kv(g, M.crnoMat, c - 0.03, c - 0.012, y0 + 0.004, y1 - T, 0.05, 0.575, { r: 0 })
  kv(g, M.crnoMat, a + 0.03, c - 0.03, y0 + 0.004, y0 + 0.02, 0.05, 0.575, { r: 0 })
  kv(g, M.celik, a + 0.035, c - 0.035, y0 + 0.2, y0 + 0.206, 0.1, 0.55, { r: 0 })
  const l = pokretna(b, 'poklopac', el, false, 0, y0, DUB - 0.022)
  const d = (y: number) => y - y0
  const telo = klasa === 'osnovna' ? M.celik : M.crno
  kv(l, M.crno, a + 0.003, c - 0.003, 0, d(y1 - T), 0, 0.024, { r: 0.0015 })
  kv(g, telo, a + 0.003, c - 0.003, y1 - T + 0.003, y1, DUB - 0.022, DUB + 0.002, { r: 0.0015 })
  if (klasa === 'visoka')
    kv(g, M.topao, a + 0.003, c - 0.003, y1 - T - 0.002, y1 - T + 0.002, DUB, DUB + 0.0035, { r: 0 })
  else {
    const m = klasa === 'osnovna' ? M.celik : M.crnoMat
    const y = d(y1 - T) - 0.045
    kv(l, m, a + 0.05, c - 0.05, y - 0.007, y + 0.007, 0.05, 0.064, { r: 0.005 })
    for (const x of [a + 0.07, c - 0.082]) kv(l, m, x, x + 0.012, y - 0.005, y + 0.005, 0.02, 0.052, { r: 0 })
    if (klasa === 'osnovna')
      for (const x of [a + 0.09, c - 0.09]) {
        const q = lat(
          g,
          M.crnoMat,
          [
            [0, 0],
            [0.021, 0],
            [0.019, 0.022],
            [0, 0.022],
          ],
          x,
          y1 - T / 2,
          DUB + 0.002,
          28,
        )
        q.rotation.x = Math.PI / 2
      }
    kv(
      g,
      M.crno,
      (a + c) / 2 - 0.06,
      (a + c) / 2 + 0.06,
      y1 - T / 2 - 0.017,
      y1 - T / 2 + 0.017,
      DUB + 0.001,
      DUB + 0.0026,
      { r: 0 },
    )
  }
}

export function plocaZaKuvanje(b: Gradnja, a: number, c: number) {
  const { M, g, o } = b
  const klasa = b.k.uredjaji.klasa
  const w = c - a >= 0.8 ? 0.78 : 0.58
  const x = (a + c) / 2
  const [z0, z1] = o.ostrvo ? [0.05, 0.56] : [0.062, 0.572]
  kv(g, M.crno, x - w / 2, x + w / 2, 0.9202, 0.9246, z0, z1, { r: 0.0014 })
  if (o.ostrvo) {
    // bez nape iznad ostrva: odvod je u samoj ploči
    kv(g, M.tamno, x - 0.055, x + 0.055, 0.9246, 0.9288, z0 + 0.06, z1 - 0.06, { r: 0.001 })
    return
  }
  if (klasa === 'visoka') return
  for (const [u, v, r] of [
    [-0.25, 0.3, 0.09],
    [0.25, 0.3, 0.075],
    [-0.25, 0.71, 0.075],
    [0.25, 0.71, 0.1],
  ] as const) {
    const q = lat(
      g,
      M.tamno,
      [
        [r - 0.0016, 0],
        [r, 0.0003],
        [r + 0.0016, 0],
      ],
      x + u * w,
      0.9247,
      z0 + v * (z1 - z0),
      56,
    )
    q.material = M.celik
    q.castShadow = false
  }
}

export function napa(b: Gradnja, a: number, c: number) {
  const { M, g } = b
  const klasa = b.k.uredjaji.klasa
  const m = klasa === 'osnovna' ? M.celik : M.crnoMat
  kv(g, m, a + 0.002, c - 0.002, LIN, LIN + 0.05, 0.01, DUB_G + (klasa === 'osnovna' ? 0.012 : 0), { r: 0.0015 })
  kv(g, M.tamno, a + 0.05, c - 0.05, LIN - 0.0015, LIN, 0.05, DUB_G - 0.05, { r: 0 })
  if (klasa !== 'osnovna')
    kv(g, M.crno, a + 0.002, c - 0.002, LIN + 0.001, LIN + 0.049, DUB_G, DUB_G + 0.004, { r: 0.001 })
}
