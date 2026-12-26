import { describe, expect, it } from 'vitest'
import { bezPodataka, mjereZaSlanje, procitajJpeg } from './jpeg.ts'

const dio = (oznaka: number, podaci: number[]) => [0xff, oznaka, 0, podaci.length + 2, ...podaci]
const tekst = (s: string) => [...s].map((c) => c.charCodeAt(0))
const okvir = dio(0xc0, [8, 0x04, 0x80, 0x06, 0x00, 1, 1, 0x11, 0])
const slika = [0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9]
const jpeg = (...z: number[][]) => new Uint8Array([0xff, 0xd8, ...z.flat(), ...okvir, ...slika])

describe('jpeg', () => {
  it('čita mjere', () => {
    expect(procitajJpeg(jpeg())).toEqual({ sirina: 1536, visina: 1152, skriveno: false })
  })
  it('nalazi i briše lokaciju, a slika ostaje ista', () => {
    const sa = jpeg(dio(0xe0, tekst('JFIF')), dio(0xe1, tekst('Exif GPS')), dio(0xed, [1]), dio(0xfe, tekst('dom')))
    expect(procitajJpeg(sa)?.skriveno).toBe(true)
    const bez = bezPodataka(sa)
    expect(bez).toEqual(jpeg(dio(0xe0, tekst('JFIF'))))
    expect(procitajJpeg(bez)?.skriveno).toBe(false)
  })
  it('ne prihvata ono što nije slika', () => {
    expect(procitajJpeg(new Uint8Array(tekst('<html>')))).toBeNull()
    expect(procitajJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 1]))).toBeNull()
    expect(procitajJpeg(new Uint8Array())).toBeNull()
  })
  it('mjere za slanje: djeljive sa 16, isti odnos, isječak unutar slike', () => {
    for (const [w, h] of [
      [4032, 3024],
      [3024, 4032],
      [1200, 1201],
      [8000, 2000],
      [1000, 5000],
      [4000, 2252],
    ] as [number, number][]) {
      const m = mjereZaSlanje(w, h)
      expect([m.w % 16, m.h % 16, Math.max(m.w, m.h)]).toEqual([0, 0, 1536])
      expect(m.w * m.h).toBeGreaterThanOrEqual(655_360)
      expect(m.iw / m.ih).toBeCloseTo(m.w / m.h, 6)
      expect(Math.min(m.x, m.y)).toBeGreaterThanOrEqual(-1e-6)
      expect(m.x + m.iw).toBeLessThanOrEqual(w + 1e-6)
      expect(m.y + m.ih).toBeLessThanOrEqual(h + 1e-6)
    }
    expect(mjereZaSlanje(4032, 3024)).toMatchObject({ w: 1536, h: 1152 })
  })
})
