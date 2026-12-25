import { describe, expect, it } from 'vitest'
import { en } from './en.ts'
import { put, tekst } from './index.ts'
import { me } from './me.ts'

const listovi = (x: object, p = ''): [string, string][] =>
  Object.entries(x).flatMap(([k, v]) => (typeof v === 'string' ? [[p + k, v]] : listovi(v, `${p}${k}.`)))

describe('tekst', () => {
  it('oba jezika imaju iste ključeve i nijedan nije prazan', () => {
    const a = listovi(me)
    const b = listovi(en)
    expect(b.map(([k]) => k)).toEqual(a.map(([k]) => k))
    for (const [k, v] of [...a, ...b]) expect(v.trim(), k).not.toBe('')
  })
  it('oba jezika koriste iste umetke', () => {
    const u = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()
    const e = Object.fromEntries(listovi(en))
    for (const [k, v] of listovi(me)) expect(u(e[k] ?? ''), k).toEqual(u(v))
  })
  it('ime firme ulazi u tekst, a adrese prate jezik', () => {
    expect(tekst('me').dno.puno).not.toContain('{')
    expect([put('me'), put('en'), put('me', 'kuhinje'), put('en', 'kuhinje')]).toEqual([
      '/',
      '/en',
      '/kuhinje',
      '/en/kuhinje',
    ])
  })
})
