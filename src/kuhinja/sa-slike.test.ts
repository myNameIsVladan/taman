import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { procitaj, zapisi } from './link.ts'
import type { Izbor } from './model.ts'
import { zbir } from './model.ts'
import { provjeri } from './pravila.ts'
import { type Gore, izSlike, naDuzinu, type Redovi, type SaSlike } from './sa-slike.ts'

const izbor = kuhinje[0]?.kuhinja.izbor as Izbor
const e = (vrsta: SaSlike['vrsta'], sirina: number, gore: Gore = 'viseci'): SaSlike => ({ vrsta, sirina, gore })
const redovi = (x: Partial<Redovi>): Redovi => ({ glavni: [], desni: [], lijevi: [], naspram: [], ostrvo: [], ...x })
const red = [
  e('frizider', 60, 'nista'),
  e('ladice', 80),
  e('sudopera', 80, 'prozor'),
  e('masina', 60),
  e('ploca-rerna', 60, 'napa'),
  e('ladice', 60, 'police'),
]
const ispravna = (r: ReturnType<typeof izSlike>) => {
  expect(r).not.toBeNull()
  const k = (r as NonNullable<typeof r>).kuhinja
  expect(provjeri(k)).toEqual([])
  expect(procitaj(zapisi(k))).toEqual({ kuhinja: k, zamjene: [] })
  return k
}

describe('kuhinja sa slike', () => {
  it('redoslijed ostaje, a prozor i police su iznad istih elemenata', () => {
    const r = izSlike({ redovi: redovi({ glavni: red }), izbor })
    const k = ispravna(r)
    expect(r?.iznova).toBe(false)
    expect(k.nizovi[0]?.donji.map((x) => x.vrsta)).toEqual(red.map((x) => x.vrsta))
    expect(k.nizovi[0]?.duzina).toBe(400)
    expect(k.otvori).toHaveLength(1)
    expect(k.nizovi[0]?.gornji.map((x) => x.vrsta)).toEqual([
      'praznina',
      'viseci',
      'praznina',
      'viseci',
      'napa',
      'police-gore',
    ])
  })
  it('dužina koju kupac upiše je tačna, od 180 do 600 cm', () => {
    for (let L = 180; L <= 600; L += 7) {
      const k = ispravna(izSlike({ redovi: redovi({ glavni: red }), izbor }, L))
      expect(k.nizovi[0]?.duzina).toBe(L)
    }
  })
  it('ugao, U, paralelna i ostrvo', () => {
    const krak = [e('ladice', 60), e('vrata', 80), e('ladice', 60)]
    const bezPloce = red.filter((x) => x.vrsta !== 'ploca-rerna')
    for (const [oblik, x] of [
      ['L', { glavni: red, desni: krak }],
      ['L', { glavni: red, lijevi: krak }],
      ['U', { glavni: red, desni: krak, lijevi: krak }],
      ['paralelna', { glavni: red, naspram: krak }],
      [
        'ostrvo',
        { glavni: bezPloce, ostrvo: [e('ladice', 80, 'nista'), e('ploca', 80, 'nista'), e('ladice', 80, 'nista')] },
      ],
    ] as const)
      expect(ispravna(izSlike({ redovi: redovi(x as Partial<Redovi>), izbor })).oblik).toBe(oblik)
  })
  it('ploča uz zid ili visoki element ostaje na svom mjestu', () => {
    const r = izSlike({
      redovi: redovi({
        glavni: [e('ploca', 60, 'prozor'), e('vrata', 60), e('sudopera', 60), e('ostava', 60, 'nista')],
      }),
      izbor,
    })
    const vrste = ispravna(r).nizovi[0]?.donji.map((x) => x.vrsta) ?? []
    expect(vrste.filter((v) => v !== 'vrata')).toEqual(['ploca', 'sudopera', 'ostava'])
    const uz = izSlike({ redovi: redovi({ glavni: [...red.slice(1, 5), e('rerna', 60, 'nista')] }), izbor })
    expect(ispravna(uz).nizovi[0]?.donji.map((x) => x.vrsta)).toEqual([
      ...red.slice(1, 5).map((x) => x.vrsta),
      'flase',
      'rerna',
    ])
  })
  it('dug niz sa strane, a rerna i frižider u dnu: L ostaje kao na slici, redoslijed isti', () => {
    const visoki = [e('rerna', 60, 'nista'), e('frizider', 60, 'nista')]
    const strana = [e('sudopera', 80), e('masina', 60), e('vrata', 60), e('ploca', 80)]
    for (const lijevi of [strana, [e('masina', 60), e('sudopera', 80), e('vrata', 60), e('ploca', 80)]]) {
      const r = izSlike({ redovi: redovi({ glavni: visoki, lijevi }), izbor })
      const k = ispravna(r)
      expect([k.oblik, r?.iznova, r?.bezDijela]).toEqual(['L', false, false])
      const vrste = (m: number) => k.nizovi.find((n) => n.mjesto === m)?.donji.map((x) => x.vrsta) ?? []
      expect(vrste(0).filter((v) => v === 'rerna' || v === 'frizider')).toEqual(['rerna', 'frizider'])
      expect(vrste(3)).toEqual(lijevi.map((x) => x.vrsta))
      expect(k.nizovi[0]?.gornji[0]?.vrsta).toBe('ugaoni')
    }
    // upisana dužina je duži zid, a to je ovdje krak
    const k = ispravna(izSlike({ redovi: redovi({ glavni: visoki, lijevi: strana }), izbor }, 420))
    expect((k.nizovi.find((n) => n.mjesto === 3)?.duzina ?? 0) + 90).toBe(420)
  })
  it('soba je šira od kratkog niza, a uz desni krak nizovi se sastaju u uglu', () => {
    const visoki = [e('frizider', 60, 'nista'), e('rerna', 60, 'nista')]
    const strana = [e('masina', 60), e('sudopera', 80), e('vrata', 60), e('ploca', 80)]
    for (const x of [{ lijevi: strana }, { desni: strana }]) {
      const k = ispravna(izSlike({ redovi: redovi({ glavni: visoki, ...x }), izbor }))
      expect(k.prostor.sirina).toBe(420)
      const n = k.nizovi[0]
      if ('desni' in x) expect((n?.pocetak ?? 0) + (n?.duzina ?? 0)).toBe(420)
      else expect(n?.pocetak).toBe(0)
    }
    expect(ispravna(izSlike({ redovi: redovi({ glavni: red.slice(1, 4) }), izbor })).prostor.sirina).toBe(360)
    // zid koji je kupac izmjerio ostaje toliki
    expect(ispravna(izSlike({ redovi: redovi({ glavni: red }), izbor }, 300)).prostor.sirina).toBe(300)
  })
  it('uski element uz ugao ne dobija viseći kojeg na slici nema', () => {
    const lijevi = [
      e('masina', 60, 'nista'),
      e('sudopera', 60, 'nista'),
      e('vrata', 60, 'nista'),
      e('ploca', 60, 'nista'),
    ]
    const k = ispravna(izSlike({ redovi: redovi({ glavni: [e('rerna', 60, 'nista')], lijevi }), izbor }))
    expect(k.nizovi.flatMap((n) => n.gornji).every((x) => x.vrsta === 'praznina')).toBe(true)
  })
  it('L sa ostrvom nemamo: zidovi ostaju, izostaje ostrvo, i to se kaže', () => {
    const visoki = [e('rerna', 60, 'nista'), e('ostava', 60, 'nista')]
    const ostrvo = [e('ladice', 90, 'nista'), e('ploca', 90, 'nista')]
    const bez = red.filter((x) => x.vrsta !== 'ploca-rerna')
    const r = izSlike({ redovi: redovi({ glavni: bez, desni: visoki, ostrvo }), izbor })
    const k = ispravna(r)
    expect([k.oblik, r?.bezDijela]).toEqual(['L', true])
    // ploča sa ostrva ne nestaje
    expect(k.nizovi.flatMap((n) => n.donji).filter((x) => x.vrsta === 'ploca')).toHaveLength(1)
  })
  it('i loše pročitana slika daje ispravnu kuhinju', () => {
    const vrste = [
      'ladice',
      'vrata',
      'sudopera',
      'ploca',
      'masina',
      'frizider',
      'rerna',
      'ostava',
      'ploca-rerna',
    ] as const
    const gore = ['viseci', 'nista', 'prozor', 'napa', 'police', 'podizna'] as const
    let x = 7
    const sl = (n: number) => {
      x = (x * 48271) % 2147483647
      return x % n
    }
    const niz = (n: number) => Array.from({ length: n }, () => e(vrste[sl(9)] ?? 'vrata', 20 + sl(120), gore[sl(6)]))
    let istih = 0
    for (let i = 0; i < 60; i++) {
      const r = izSlike({
        redovi: redovi({
          glavni: niz(1 + sl(8)),
          desni: i % 3 ? [] : niz(1 + sl(4)),
          lijevi: i % 5 ? [] : niz(1 + sl(4)),
          ostrvo: i % 4 ? [] : niz(1 + sl(3)),
        }),
        izbor,
      })
      ispravna(r)
      const sve = r?.kuhinja.nizovi.flatMap((n) => n.donji) ?? []
      expect(sve.filter((q) => q.vrsta === 'sudopera').length).toBeLessThanOrEqual(1)
      if (!r?.iznova) istih++
    }
    expect(istih).toBeGreaterThan(20)
  })
  it('širine se uklope na centimetar', () => {
    for (const L of [260, 283, 299, 412, 599]) expect(zbir(naDuzinu(red.slice(1), L) ?? [])).toBe(L)
    expect(naDuzinu([e('frizider', 60)], 40)).toBeNull()
  })
})
