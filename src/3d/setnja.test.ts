import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { kutije, okviri } from './prostor.ts'
import { type Hod, korak, pocetak, type Smjer, slobodno } from './setnja.ts'

describe('šetnja', () => {
  it('u svakoj kuhinji postoji mjesto za stajanje, a nasumičan hod ne ulazi u zid ni u elemente', () => {
    let s = 7
    const r = () => {
      s = (s * 16807) % 2147483647
      return s / 2147483647
    }
    for (const { id, kuhinja: k } of kuhinje) {
      const P = { w: k.prostor.sirina / 100, d: k.prostor.dubina / 100, kutije: kutije(k, okviri(k)) }
      const m = pocetak(P, P.w / 2, P.d)
      expect(m, id).not.toBeNull()
      const h: Hod = { x: m?.[0] ?? 0, z: m?.[1] ?? 0, u: 0, v: 0, ka: null }
      let put = 0
      for (let i = 0; i < 4000; i++) {
        if (i % 40 === 0) h.u = r() * 6.28
        const [x, z] = [h.x, h.z]
        korak(h, P, new Set<Smjer>(['n']), 0.03)
        put += Math.hypot(h.x - x, h.z - z)
        expect(slobodno(P, h.x, h.z), id).toBe(true)
      }
      expect(put, id).toBeGreaterThan(5)
    }
  })
  it('dodir poda vodi do tog mjesta i staje', () => {
    const P = { w: 4, d: 5, kutije: [] }
    const h: Hod = { x: 1, z: 1, u: 0, v: 0, ka: [3, 4] }
    for (let i = 0; i < 400 && h.ka; i++) korak(h, P, new Set(), 0.02)
    expect(h.ka).toBeNull()
    expect(Math.hypot(h.x - 3, h.z - 4)).toBeLessThan(0.05)
  })
})
