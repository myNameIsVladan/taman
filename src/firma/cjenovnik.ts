import type { Cjenovnik } from './oblik.ts'

/**
 * Ogledni cjenovnik, u evrima; nije ga potvrdio majstor (P5).
 * Cijena je po elementu. Zbir je blizu prototipa, koji je računao po dužnom metru (bijela 580 €/m, orah 1.510 €/m sa ostrvom).
 */
export const cjenovnik: Cjenovnik = {
  elementi: {
    ladice: { osnova: 60, poMetru: 260 },
    vrata: { osnova: 45, poMetru: 215 },
    sudopera: { osnova: 50, poMetru: 215 },
    masina: { osnova: 40, poMetru: 130 },
    ploca: { osnova: 60, poMetru: 240 },
    'ploca-rerna': { osnova: 60, poMetru: 180 },
    ugaoni: { osnova: 120, poMetru: 260 },
    visoki: { osnova: 120, poMetru: 480 },
    viseci: { osnova: 30, poMetru: 220 },
    napa: { osnova: 35, poMetru: 210 },
    'viseci-ugaoni': { osnova: 70, poMetru: 220 },
    ostrvo: { osnova: 60, poMetru: 330 },
    popuna: { osnova: 25, poMetru: 100 },
    flase: { osnova: 45, poMetru: 215 },
    otpad: { osnova: 45, poMetru: 215 },
    police: { osnova: 45, poMetru: 190 },
    'ladica-vrata': { osnova: 55, poMetru: 235 },
    'tri-ladice': { osnova: 65, poMetru: 270 },
    'police-gore': { osnova: 30, poMetru: 190 },
    podizna: { osnova: 35, poMetru: 230 },
  },
  boja: { kreda: 1, maslina: 1.29, antracit: 1.29, plava: 1.36, orah: 1.83, hrast: 1.83 },
  front: { ravni: 1, ramovani: 1.16, rebrasti: 1.22, staklo: 1.35 },
  ploca: { dekor: 85, kamen: 295, tamni: 330, travertin: 340 },
  obloga: { plocice: 60, 'obloga-dekor': 70, 'obloga-kamen': 155, 'obloga-tamni': 190, 'obloga-travertin': 200 },
  rucka: { crna: 12, mesing: 36, zlijeb: 50 },
  ladica: 42,
  mehanizam: { flase: 75, otpad: 95, izvlacna: 290, podizna: 85 },
  sudopera: { podgradna: 160, dvostruka: 230, keramicka: 290 },
  slavina: { celik: 90, crna: 130, bronza: 160 },
  led: 160,
  montaza: 0.1,
  raspon: 0.1,
  uredjaji: {
    osnovna: { frizider: 480, rerna: 290, ploca: 230, napa: 130, masina: 320 },
    srednja: { frizider: 780, rerna: 480, ploca: 390, napa: 210, masina: 490 },
    visoka: { frizider: 1550, rerna: 1100, ploca: 890, napa: 460, masina: 900 },
  },
}
