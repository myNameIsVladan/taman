import { describe, expect, it } from 'vitest'
import { POLJA } from '../kuhinja/cijena.ts'
import { provjeri } from '../kuhinja/pravila.ts'
import type { Mreza } from './openai.ts'
import { oblikSlike, prepoznaj, type SlikaAi, uKuhinju, uputstvoSlike } from './prepoznaj.ts'
import { zahtjevUzor } from './zahtjev.ts'

const ai: SlikaAi = {
  slika: 'kuhinja',
  raspored: '',
  odsjeceno: false,
  cijela: true,
  glavni: [
    { vrsta: 'frizider', sirina: 60, gore: 'nista' },
    { vrsta: 'ladice', sirina: 80, gore: 'viseci' },
    { vrsta: 'sudopera', sirina: 80, gore: 'viseci' },
    { vrsta: 'ladice', sirina: 60, gore: 'viseci' },
    { vrsta: 'ploca-rerna', sirina: 60, gore: 'napa' },
    { vrsta: 'vrata', sirina: 40, gore: 'viseci' },
  ],
  desni: [],
  lijevi: [],
  naspram: [],
  ostrvo: [],
  ...{ front: 'ravni', boja: 'maslina', bojaGore: 'orah', rucka: 'crna', ploca: 'kamen', obloga: 'plocice' },
  ...{ sudopera: 'podgradna', slavina: 'crna', pod: 'pod-hrast', zid: 'zid-bijela' },
  led: false,
  priblizno: ['rucka', 'boja'],
}
describe('čitanje slike', () => {
  it('samo oznake iz kataloga', () => {
    expect(oblikSlike.safeParse(ai).success).toBe(true)
    expect(oblikSlike.safeParse({ ...ai, boja: 'crvena' }).success).toBe(false)
    expect(uputstvoSlike()).not.toMatch(/undefined|\[object/)
    expect(zahtjevUzor()).not.toMatch(/undefined|\{/)
  })
  it('od pročitanog nastaje ispravna kuhinja sa tim materijalima', () => {
    const r = uKuhinju(ai, 420)
    if (!r) throw new Error('nema kuhinje')
    expect(provjeri(r.kuhinja)).toEqual([])
    expect(r.kuhinja.nizovi[0]?.duzina).toBe(420)
    for (const f of POLJA) expect(r.kuhinja.izbor[f]).toBe(ai[f])
    expect(r.priblizno).toEqual(['boja', 'rucka'])
  })
  it('bez kuhinje na slici nema ni rezultata', () => {
    expect(uKuhinju({ ...ai, slika: 'nije_kuhinja' }, null)).toBeNull()
    expect(uKuhinju({ ...ai, glavni: [] }, null)).toBeNull()
  })
  it('slika ide kao slika, i ništa se ne čuva kod njih', async () => {
    let t: { store?: boolean; input?: { content: { type: string }[] }[] } = {}
    const mreza = (async (_: unknown, o?: RequestInit) => {
      t = JSON.parse(String(o?.body))
      return Response.json({
        status: 'completed',
        output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(ai) }] }],
        usage: { input_tokens: 5000, output_tokens: 1000 },
      })
    }) as Mreza
    const r = await prepoznaj({ kljuc: 'x', mreza }, new Uint8Array([1]), null)
    expect(r.cijena).toBe(1000)
    expect(t.store).toBe(false)
    expect(t.input?.[1]?.content[0]?.type).toBe('input_image')
  })
})
