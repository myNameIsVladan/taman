import { describe, expect, it } from 'vitest'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { cijena, ponuda } from '../kuhinja/cijena.ts'
import { procitaj } from '../kuhinja/link.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { provjeri } from '../kuhinja/pravila.ts'
import { tekst } from '../tekst/index.ts'
import { type Mreza, Neuspjeh } from './openai.ts'
import { bezBrojki, type OdgovorAi, oblikOdgovora, odgovori, savjet, uputstvo } from './savjetnik.ts'

const kuhinja = (id: string) => kuhinje.find((x) => x.id === id)?.kuhinja as Kuhinja
const orah = kuhinja('orah')
type P = OdgovorAi['prijedlozi'][number]
const p = (x: Partial<P>): P => ({
  naziv: 'Mirna kuhinja',
  razlog: 'Mat površina manje pokazuje otiske.',
  ...{ front: null, boja: null, bojaGore: null, rucka: null, ploca: null, obloga: null },
  ...{ sudopera: null, slavina: null, pod: null, zid: null, led: null, ambijent: null },
  ...{ klasa: null, oblik: null, raspored: null, duzinaGlavnogZida: null },
  ...x,
})
const o = (prijedlozi: P[], x: Partial<OdgovorAi> = {}): OdgovorAi => ({
  tema: 'kuhinja',
  tekst: 'Evo prijedloga.',
  budzet: null,
  traziPovoljnije: false,
  prijedlozi,
  ...x,
})
const iz = (zapis: string) => {
  const r = procitaj(zapis)
  if ('greska' in r) throw new Error(r.greska)
  return r.kuhinja
}

describe('savjetnik', () => {
  it('AI ne može da vrati ništa čega nema u katalogu', () => {
    expect(oblikOdgovora.safeParse(o([p({ boja: 'maslina' })])).success).toBe(true)
    expect(oblikOdgovora.safeParse(o([p({ boja: 'ruzicasta' })])).success).toBe(false)
    expect(oblikOdgovora.safeParse(o([p({}), p({}), p({})])).success).toBe(false)
  })
  it('mijenja samo traženo, a cijena je iz cjenovnika', () => {
    const r = odgovori(orah, o([p({ boja: 'maslina' })]), 'me')
    const k = iz(r.prijedlozi[0]?.zapis ?? '')
    expect(k.izbor).toEqual({ ...orah.izbor, boja: 'maslina', bojaGore: 'maslina' })
    expect(k.nizovi).toEqual(orah.nizovi)
    const c = cijena(k)
    expect(r.prijedlozi[0]?.cijena).toEqual([c.od, c.do])
  })
  it('svaki prijedlog za svaku kuhinju prolazi pravila i staje u link', () => {
    for (const { kuhinja: k, id } of kuhinje)
      for (const x of [
        p({ raspored: 'ladice' }),
        p({ raspored: 'povoljno', boja: 'kreda' }),
        p({ oblik: 'zid' }),
        p({ oblik: 'L' }),
        p({ oblik: 'U' }),
        p({ oblik: 'ostrvo' }),
        p({ duzinaGlavnogZida: 260 }),
        p({ duzinaGlavnogZida: 520, front: 'ramovani' }),
        p({ ploca: ponuda('ploca')[0] as string, led: true, klasa: 'visoka' }),
      ]) {
        const r = odgovori(k, o([x]), 'me')
        for (const q of r.prijedlozi) expect(provjeri(iz(q.zapis)), `${id} ${JSON.stringify(x)}`).toEqual([])
        if (!r.prijedlozi.length) expect(r.tekst.length).toBeGreaterThan(20)
      }
  })
  it('nemoguća dužina: kaže da ne staje, bez prijedloga', () => {
    const r = odgovori(orah, o([p({ duzinaGlavnogZida: 40 })]), 'me')
    expect(r.prijedlozi).toEqual([])
    expect(r.tekst).toContain(tekst('me').sav.neStaje)
  })
  it('drugi oblik ne produžava zid koji je kupac zadao', () => {
    const r = odgovori(orah, o([p({ oblik: 'L', raspored: 'ladice' })]), 'me')
    const k = iz(r.prijedlozi[0]?.zapis ?? '')
    expect(k.oblik).toBe('L')
    expect(k.nizovi.find((n) => n.mjesto === 0)?.duzina).toBe(420)
  })
  it('budžet se poštuje, a kad ne može, to se kaže', () => {
    const c = cijena(orah)
    const budzet = Math.round(c.do * 0.8)
    const r = odgovori(orah, o([p({ ambijent: 'sjever' })], { budzet }), 'me')
    expect(r.prijedlozi[0]?.cijena[1]).toBeLessThanOrEqual(budzet)
    expect(r.tekst).not.toContain(tekst('me').sav.iznadBudzeta)
    const malo = odgovori(orah, o([p({ ambijent: 'sjever' })], { budzet: 500 }), 'me')
    expect(malo.tekst).toContain(tekst('me').sav.iznadBudzeta)
  })
  it('uklapanje u budžet ne mijenja boju koju je kupac tražio', () => {
    const budzet = Math.round(cijena(orah).do * 0.75)
    const r = odgovori(orah, o([p({ naziv: 'Tamni antracit', boja: 'antracit' })], { budzet }), 'me')
    expect(iz(r.prijedlozi[0]?.zapis ?? '').izbor.boja).toBe('antracit')
    expect(r.prijedlozi[0]?.cijena[1]).toBeLessThanOrEqual(budzet)
  })
  it('„povoljnija“ nikad nije skuplja, a ista kuhinja nije prijedlog', () => {
    const bijela = kuhinja('bijela')
    expect(odgovori(bijela, o([p({ boja: 'orah' })], { traziPovoljnije: true }), 'me').prijedlozi).toEqual([])
    const r = odgovori(orah, o([p({ boja: orah.izbor.boja })]), 'me')
    expect(r).toEqual({ tekst: tekst('me').sav.bezPrijedloga, prijedlozi: [] })
  })
  it('van teme i radovi na struji imaju gotov odgovor bez prijedloga', () => {
    for (const j of ['me', 'en'] as const) {
      const T = tekst(j).sav
      const s = 'Spojite plavu žicu na nulu.'
      expect(odgovori(orah, o([p({ boja: 'kreda' })], { tema: 'van_teme', tekst: s }), j)).toEqual({
        tekst: T.vanTeme,
        prijedlozi: [],
      })
      expect(odgovori(orah, o([], { tema: 'struja_voda_gas', tekst: s }), j).tekst).toBe(T.majstor)
    }
  })
  it('cijene i mjere koje napiše AI ispadaju iz teksta', () => {
    expect(bezBrojki('Maslinasta je mirna. Košta oko 4.500 €. Ploča je duga 320 cm. Imate 2 djece.')).toBe(
      'Maslinasta je mirna. Imate 2 djece.',
    )
    expect(bezBrojki('To je 4 m kuhinje.')).toBe('')
  })
  it('uputstvo navodi cijeli katalog', () => {
    const s = uputstvo(orah, 'me')
    for (const f of ['boja', 'ploca', 'front', 'rucka'] as const)
      for (const id of ponuda(f)) expect(s).toContain(`  ${id}: `)
  })
})

describe('poziv', () => {
  const mreza = (status: number, tijelo: unknown, vidi?: (b: Record<string, unknown>) => void) =>
    (async (_: unknown, i: RequestInit) => {
      vidi?.(JSON.parse(String(i.body)))
      return new Response(JSON.stringify(tijelo), { status })
    }) as unknown as Mreza
  const odgovor = (text: string) => ({
    status: 'completed',
    output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text }] }],
    usage: { input_tokens: 4000, output_tokens: 600 },
  })
  const pitanje = [{ ko: 'kupac' as const, tekst: 'Topla, sa drvetom' }]

  it('traži zadati oblik, ne čuva kod OpenAI-ja i računa stvarnu cijenu', async () => {
    let b: Record<string, unknown> = {}
    const m = mreza(200, odgovor(JSON.stringify(o([p({ boja: 'hrast' })]))), (x) => {
      b = x
    })
    const r = await savjet({ kljuc: 'x', mreza: m }, orah, pitanje, 'me')
    expect(r.odgovor.prijedlozi).toHaveLength(1)
    expect(r.cijena).toBeCloseTo(700)
    expect(b.store).toBe(false)
    expect(JSON.stringify(b.text)).toContain('"strict":true')
  })
  it('odgovor van oblika je neuspjeh koji ipak košta', async () => {
    const e = await savjet({ kljuc: 'x', mreza: mreza(200, odgovor('{"tekst":')) }, orah, pitanje, 'me').catch((x) => x)
    expect(e).toBeInstanceOf(Neuspjeh)
    expect(e.cijena).toBeCloseTo(700)
  })
  it('odbijen poziv ne košta', async () => {
    const e = await savjet({ kljuc: 'x', mreza: mreza(429, { error: { code: 'x' } }) }, orah, pitanje, 'me').catch(
      (x) => x,
    )
    expect(e).toMatchObject({ razlog: 'nedostupno', cijena: 0 })
  })
})
