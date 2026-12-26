// Način izrade: ogledne vrijednosti u milimetrima, potvrđuje ih majstor (P5). Za novu firmu mijenja se samo ovaj fajl.
export const izrada = {
  iverica: 18,
  front: 19,
  /** Leđa se pribijaju otpozadi i sa svake strane su kraća za 2 mm. */
  ledja: 3,
  ledjaKrace: 4,
  sokla: { visina: 90, uvucena: 65 },
  /** Prostor iza donjih za cijevi i kablove. */
  izaDonjih: 20,
  donji: { visina: 810, dubina: 560 },
  viseci: { dubina: 355 },
  veznik: 100,
  policaKraca: 2,
  policaPlica: 20,
  ploca: { debljina: 20, dubina: 622, izrezOdIvice: 60 },
  obloga: 12,
  /** Izvlačenje u metalnim stranicama (Blum TANDEMBOX ili slično): dno i leđa se računaju od unutrašnje širine. */
  ladica: { duzina: 500, dnoUze: 75, dnoKrace: 24, ledjaUza: 87, plitka: 84, duboka: 199, debljina: 16, dubokaOd: 300 },
  /** Najveća visina vrata za 2, 3 i 4 šarke; iznad toga pet. */
  sarke: [900, 1600, 2000],
  rernaNisa: { sirina: 564, visina: 595 },
  frizider: { nisa: 1780 },
  prikljucci: {
    voda: 550,
    odvod: 450,
    struja: 600,
    strujaPloce: 600,
    strujaRerne: 700,
    strujaFrizidera: 2000,
    strujaNape: 2100,
    odvodNape: 2200,
  },
} as const
