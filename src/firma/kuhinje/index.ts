// Šest kuhinja iz speca. Zadaju se prostorija i izbor, a raspored slaže isti račun kao u konfiguratoru.
import type { Izbor, Kuhinja, Otvor, Uredjaj } from '../../kuhinja/model.ts'
import { slozi, type Zahtjev } from '../../kuhinja/raspored/oblici.ts'
import { KUHINJE, type OznakaKuhinje } from './oznake.ts'

export { KUHINJE }

export type Nivo = 'osnovna' | 'srednja' | 'premium'
export type OglednaKuhinja = {
  id: OznakaKuhinje
  nivo: Nivo
  ime: { me: string; en: string }
  opis: { me: string; en: string }
  kuhinja: Kuhinja
}
/** Granice nivoa iz speca, cijena „od“ u evrima bez uređaja. */
export const NIVO_OD: Record<Nivo, number> = { osnovna: 1800, srednja: 4000, premium: 9000 }

const osnovni: Izbor = {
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
const SVE: Uredjaj[] = ['frizider', 'rerna', 'ploca', 'napa', 'masina']
const prozor = (zid: Otvor['zid'], od: number, sirina: number, parapet = 90, visina = 130): Otvor => ({
  vrsta: 'prozor',
  zid,
  od,
  sirina,
  parapet,
  visina,
})
type Zadato = Omit<OglednaKuhinja, 'id' | 'kuhinja'> & {
  z: Omit<Zahtjev, 'izbor' | 'uredjaji' | 'polazna'> & {
    izbor: Partial<Izbor>
    klasa: Kuhinja['uredjaji']['klasa']
    vrste?: Uredjaj[]
  }
}

const zadato: Record<OznakaKuhinje, Zadato> = {
  bijela: {
    nivo: 'osnovna',
    ime: { me: 'Bijela sa hrastom', en: 'White with oak' },
    opis: {
      me: 'Bijeli fronti, ploča u dekoru hrasta. Mali prostor izgleda šire.',
      en: 'White fronts, oak-effect worktop. A small room looks wider.',
    },
    z: {
      oblik: 'zid',
      prostor: { sirina: 270, dubina: 420, visina: 260 },
      otvori: [prozor(2, 60, 150)],
      voda: { zid: 0, od: 140 },
      struja: { zid: 0, od: 220 },
      nacin: 'povoljno',
      klasa: 'osnovna',
      izbor: { boja: 'kreda', bojaGore: 'kreda', ploca: 'dekor', obloga: 'plocice', rucka: 'crna', slavina: 'crna' },
    },
  },
  maslinasta: {
    nivo: 'osnovna',
    ime: { me: 'Maslinasta', en: 'Olive' },
    opis: {
      me: 'Prigušena zelena, mat. Topla i kad je dan oblačan.',
      en: 'Muted matt green. Warm even on a cloudy day.',
    },
    z: {
      oblik: 'L',
      prostor: { sirina: 270, dubina: 340, visina: 260 },
      otvori: [prozor(3, 110, 130)],
      voda: { zid: 0, od: 110 },
      struja: { zid: 1, od: 150 },
      nacin: 'ladice',
      klasa: 'osnovna',
      zeljeno: { 1: { pocetak: 90, duzina: 120 } },
      izbor: {
        boja: 'maslina',
        bojaGore: 'maslina',
        ploca: 'dekor',
        obloga: 'plocice',
        rucka: 'crna',
        slavina: 'crna',
        led: false,
      },
    },
  },
  tamna: {
    nivo: 'srednja',
    ime: { me: 'Tamna sa drvetom', en: 'Dark with wood' },
    opis: { me: 'Orah gore, antracit dolje, svjetlo između.', en: 'Walnut above, anthracite below, light in between.' },
    z: {
      oblik: 'L',
      prostor: { sirina: 360, dubina: 460, visina: 262 },
      otvori: [prozor(3, 150, 180)],
      voda: { zid: 0, od: 170 },
      struja: { zid: 1, od: 170 },
      nacin: 'ladice',
      klasa: 'srednja',
      zeljeno: { 1: { pocetak: 90, duzina: 180 } },
      izbor: {
        boja: 'antracit',
        bojaGore: 'orah',
        ploca: 'tamni',
        obloga: 'obloga-tamni',
        slavina: 'crna',
        pod: 'pod-tamni',
        ambijent: 'grad',
      },
    },
  },
  plava: {
    nivo: 'srednja',
    ime: { me: 'Plava ramovana', en: 'Blue framed' },
    opis: { me: 'Ramovani fronti u plavoj koja ne umara.', en: 'Framed fronts in a blue you will not tire of.' },
    z: {
      oblik: 'U',
      prostor: { sirina: 300, dubina: 480, visina: 262 },
      otvori: [prozor(0, 95, 110, 105, 125)],
      voda: { zid: 0, od: 150 },
      struja: { zid: 1, od: 170 },
      nacin: 'ladice',
      klasa: 'srednja',
      zeljeno: { 1: { pocetak: 90, duzina: 150 }, 3: { pocetak: 90, duzina: 150 } },
      izbor: {
        front: 'ramovani',
        boja: 'plava',
        bojaGore: 'plava',
        rucka: 'mesing',
        sudopera: 'keramicka',
        ambijent: 'sjever',
      },
    },
  },
  hrast: {
    nivo: 'premium',
    ime: { me: 'Svijetli hrast i travertin', en: 'Light oak and travertine' },
    opis: { me: 'Dva reda, svijetli hrast i travertin.', en: 'Two runs of light oak with travertine.' },
    z: {
      oblik: 'paralelna',
      prostor: { sirina: 405, dubina: 300, visina: 262 },
      otvori: [prozor(3, 75, 150, 0, 230)],
      voda: { zid: 0, od: 160 },
      struja: { zid: 2, od: 220 },
      nacin: 'ladice',
      klasa: 'visoka',
      izbor: {
        boja: 'hrast',
        bojaGore: 'hrast',
        ploca: 'travertin',
        obloga: 'obloga-travertin',
        pod: 'pod-sivi',
        zid: 'zid-pijesak',
      },
    },
  },
  orah: {
    nivo: 'premium',
    ime: { me: 'Orah i kamen', en: 'Walnut and stone' },
    opis: { me: 'Jedno stablo preko svih frontova.', en: 'One tree across every front.' },
    z: {
      oblik: 'ostrvo',
      prostor: { sirina: 550, dubina: 720, visina: 262 },
      otvori: [prozor(3, 55, 440, 0, 248)],
      voda: { zid: 0, od: 280 },
      struja: { zid: 0, od: 400 },
      nacin: 'ladice',
      klasa: 'visoka',
      zeljeno: { 0: { pocetak: 130, duzina: 420 } },
      izbor: {},
    },
  },
}

export const kuhinje: OglednaKuhinja[] = KUHINJE.map((id) => {
  const { nivo, ime, opis, z } = zadato[id]
  const { izbor, klasa, vrste, ...ostalo } = z
  const r = slozi({
    ...ostalo,
    izbor: { ...osnovni, ...izbor },
    uredjaji: { klasa, vrste: vrste ?? SVE, uCijeni: false },
    polazna: id,
  })
  if ('razlog' in r) throw new Error(`Kuhinja „${ime.me}“ ne može da se složi: ${r.razlog.kod}`)
  return { id, nivo, ime, opis, kuhinja: r.kuhinja }
})
