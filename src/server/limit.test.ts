import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { DNEVNO, Limit, type Rezervacija } from './limit.ts'

let fajl = ''
let sada = new Date('2026-12-26T12:00:00Z')
const novi = (dolara = 10) => new Limit(fajl, dolara, () => sada)
const ok = (r: ReturnType<Limit['rezervisi']>): Rezervacija => {
  if ('greska' in r) throw new Error(r.greska)
  return r
}
beforeEach(() => {
  fajl = join(mkdtempSync(join(tmpdir(), 'limit-')), 'ai.json')
  sada = new Date('2026-12-26T12:00:00Z')
})

describe('limit AI potrošnje', () => {
  it('istovremeni pozivi zajedno ne prelaze mjesečni limit', () => {
    const l = novi(1)
    const r = Array.from({ length: 8 }, (_, i) => l.rezervisi('slike', `a${i}`, 200_000))
    expect(r.filter((x) => !('greska' in x))).toHaveLength(5)
    expect(r[5]).toEqual({ greska: 'mjesecni_limit', kada: '2027-01-01' })
  })
  it('upisuje stvarnu cijenu, a ne rezervisanu', () => {
    const l = novi(1)
    ok(l.rezervisi('slike', 'a', 900_000)).uspjelo(50_000)
    expect(l.potroseno).toBe(50_000)
    ok(l.rezervisi('slike', 'a', 900_000))
  })
  it('dvije slike i deset poruka po posjetiocu dnevno', () => {
    const l = novi()
    for (const vrsta of ['slike', 'poruke'] as const) {
      for (let i = 0; i < DNEVNO[vrsta]; i++) ok(l.rezervisi(vrsta, 'a', 10)).uspjelo(10)
      expect(l.rezervisi(vrsta, 'a', 10)).toEqual({ greska: 'dnevni_limit', kada: '2026-12-27' })
    }
    expect(l.stanje('a')).toEqual({ slike: 0, poruke: 0, citanja: 5 })
    expect(l.stanje('b')).toEqual({ slike: 2, poruke: 10, citanja: 5 })
  })
  it('dva poziva istog posjetioca u isto vrijeme ne zaobiđu dnevni broj', () => {
    const l = novi()
    ok(l.rezervisi('slike', 'a', 10))
    ok(l.rezervisi('slike', 'a', 10))
    expect(l.rezervisi('slike', 'a', 10)).toHaveProperty('greska', 'dnevni_limit')
  })
  it('neuspio poziv se ne računa posjetiocu, a plaćeno ostaje upisano', () => {
    const l = novi()
    ok(l.rezervisi('slike', 'a', 200_000)).nijeUspjelo(0)
    expect(l.stanje('a').slike).toBe(2)
    expect(l.potroseno).toBe(0)
    // ne zna se da li je naplaćeno: računa se kao da jeste
    ok(l.rezervisi('slike', 'a', 200_000)).nijeUspjelo(null)
    expect(l.stanje('a').slike).toBe(2)
    expect(l.potroseno).toBe(200_000)
  })
  it('ponavljanje plaćenih neuspjeha se zaustavi', () => {
    const l = novi()
    for (let i = 0; i < 6; i++) ok(l.rezervisi('slike', 'a', 100)).nijeUspjelo(100)
    expect(l.rezervisi('slike', 'a', 100)).toHaveProperty('greska', 'dnevni_limit')
    expect(l.stanje('a').slike).toBe(0)
  })
  it('novi dan po našem vremenu vraća dnevni broj, ne i mjesečnu potrošnju', () => {
    const l = novi()
    for (let i = 0; i < 2; i++) ok(l.rezervisi('slike', 'a', 100)).uspjelo(100)
    sada = new Date('2026-12-26T22:59:00Z')
    expect(l.stanje('a').slike).toBe(0)
    sada = new Date('2026-12-26T23:01:00Z')
    expect(l.stanje('a').slike).toBe(2)
    expect(l.potroseno).toBe(200)
  })
  it('novi mjesec se sam ponovo uključi, i kad je poziv počeo u starom', () => {
    const l = novi(1)
    const r = ok(l.rezervisi('slike', 'a', 1_000_000))
    expect(l.imaNovca(1)).toBe(false)
    sada = new Date('2027-01-01T08:00:00Z')
    expect(l.imaNovca(1_000_000)).toBe(true)
    r.uspjelo(70_000)
    expect(l.potroseno).toBe(70_000)
    expect(l.stanje('a').slike).toBe(2)
  })
  it('preživi ponovno pokretanje; poziv prekinut gašenjem računa se kao plaćen', () => {
    const l = novi()
    ok(l.rezervisi('slike', 'a', 100)).uspjelo(60)
    ok(l.rezervisi('slike', 'a', 100))
    const drugi = novi()
    expect(drugi.potroseno).toBe(160)
    expect(drugi.stanje('a').slike).toBe(0)
  })
  it('u fajlu nema adrese posjetioca, a oštećen fajl zaustavlja AI', () => {
    const l = novi()
    ok(l.rezervisi('poruke', '192.168.1.77', 5)).uspjelo(5)
    expect(readFileSync(fajl, 'utf8')).not.toContain('192.168')
    writeFileSync(fajl, '{"mjesec":')
    expect(() => novi().potroseno).toThrow()
  })
})
