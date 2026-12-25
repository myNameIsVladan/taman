// Samo za testove: nasumične prostorije i zahtjevi, uvijek isti za isti broj.
import type { Izbor, Oblik, Otvor, Prostor, Uredjaji, Zid } from './model.ts'
import { duzinaZida, OBLICI, preklapa } from './model.ts'
import type { Zahtjev } from './raspored/oblici.ts'

export const kocka = (sjeme: number) => () => {
  sjeme = (sjeme + 0x6d2b79f5) | 0
  let t = Math.imul(sjeme ^ (sjeme >>> 15), 1 | sjeme)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const IZBOR: Izbor = {
  front: 'ravni',
  boja: 'orah',
  bojaGore: 'orah',
  rucka: 'zlijeb',
  ploca: 'kamen',
  obloga: 'obloga-kamen',
  sudopera: 'podgradna',
  slavina: 'bronza',
  pod: 'pod-hrast',
  zid: 'zid-bijela',
  led: true,
  ambijent: 'jutro',
}
export const SVI: Uredjaji = {
  klasa: 'srednja',
  vrste: ['frizider', 'rerna', 'ploca', 'napa', 'masina'],
  uCijeni: true,
}

export function nasumicanZahtjev(sjeme: number, oblik?: Oblik): Zahtjev {
  const r = kocka(sjeme)
  const c = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
  const prostor: Prostor = { sirina: c(150, 600), dubina: c(150, 800), visina: c(230, 300) }
  const otvori: Otvor[] = []
  for (let i = c(0, 3); i > 0; i--) {
    const zid = c(0, 3) as Zid
    const vrata = r() < 0.4
    const sirina = vrata ? c(70, 100) : c(60, 200)
    const slobodno = duzinaZida(prostor, zid) - sirina
    if (slobodno < 0) continue
    const od = c(0, slobodno)
    if (otvori.some((o) => o.zid === zid && preklapa(o.od, o.od + o.sirina, od, od + sirina))) continue
    const parapet = vrata ? 0 : c(0, 120)
    otvori.push({
      vrsta: vrata ? 'vrata' : 'prozor',
      zid,
      od,
      sirina,
      parapet,
      visina: vrata ? 205 : c(60, 220 - parapet),
    })
  }
  const o = oblik ?? (OBLICI[c(0, 4)] as Oblik)
  return {
    oblik: o,
    prostor,
    otvori,
    voda: { zid: 0, od: c(0, prostor.sirina) },
    struja: { zid: 0, od: c(0, prostor.sirina) },
    izbor: IZBOR,
    uredjaji: { ...SVI, vrste: SVI.vrste.filter(() => r() < 0.85) },
    nacin: r() < 0.5 ? 'povoljno' : 'ladice',
    polazna: null,
  }
}
