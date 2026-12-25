import { describe, expect, it } from 'vitest'
import { type Podesavanje, podesavanje, provjeri } from './provjera.ts'

const uz = (f: (p: Podesavanje) => void) => {
  const p = structuredClone(podesavanje)
  f(p)
  return provjeri(p)
}

describe('podešavanje firme', () => {
  it('ogledna firma je potpuna', () => expect(provjeri(podesavanje)).toEqual([]))
  it('kaže koja cijena nedostaje', () => {
    const l = uz((p) => {
      delete p.cjenovnik.ploca.travertin
    })
    expect(l).toHaveLength(1)
    expect(l[0]).toContain('Travertin')
  })
  it('materijal van ponude ne traži cijenu', () =>
    expect(
      uz((p) => {
        delete p.cjenovnik.ploca.travertin
        for (const m of p.materijali) if (m.id === 'travertin') m.uPonudi = false
      }),
    ).toEqual([]))
  it('odbija prazan prevod, nulu, dvostruku oznaku i presvijetlu boju', () => {
    expect(uz((p) => Object.assign(p.materijali[0]?.ime ?? {}, { en: ' ' }))[0]).toContain('ime.en')
    expect(uz((p) => Object.assign(p.cjenovnik.ploca, { kamen: 0 }))[0]).toContain('ploca.kamen')
    expect(uz((p) => p.materijali.push(structuredClone(p.materijali[0]) as never)).join()).toContain('dva puta')
    expect(uz((p) => Object.assign(p.firma, { bojaLinije: '#7FA2FF' }))[0]).toContain('kontrast')
  })
  it('odbija praznu grupu i uređaj bez cijene u jednoj klasi', () => {
    expect(
      uz((p) => {
        for (const m of p.materijali) if (m.grupa === 'pod') m.uPonudi = false
      }).join(),
    ).toContain('„pod“')
    expect(
      uz((p) => {
        delete p.cjenovnik.uredjaji.visoka?.rerna
      }).join(),
    ).toContain('Rerna, visoka klasa')
  })
})
