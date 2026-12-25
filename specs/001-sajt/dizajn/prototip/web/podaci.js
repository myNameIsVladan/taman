// Sadržaj koji dijele obje verzije: materijali, oblici, koraci posla.
export const MATERIJALI = [
  { id: 'orah', ime: 'Orah', grupa: 'front', nivo: '€€€', vrsta: 'furnir', a: 'boja', v: 'orah', slika: 'p-orah-blizu', opis: 'Pravo drvo, jedno stablo preko svih frontova. S godinama malo posvijetli.' },
  { id: 'hrast', ime: 'Svijetli hrast', grupa: 'front', nivo: '€€€', vrsta: 'furnir', a: 'boja', v: 'hrast', slika: 'p-hrast-blizu', opis: 'Pravo drvo, sitnih pora. Uz bijeli zid ostaje mirno.' },
  { id: 'plava', ime: 'Plava', grupa: 'front', nivo: '€€€', vrsta: 'ramovana, mat lak', a: 'boja', v: 'plava', slika: 'p-plava-blizu', opis: 'Tanak ram oko svakog fronta, u prigušenoj plavoj.' },
  { id: 'maslina', ime: 'Maslinasta', grupa: 'front', nivo: '€€', vrsta: 'mat lak', a: 'boja', v: 'maslina', slika: 'p-maslinasta-blizu', opis: 'Mat površina koja ne pokazuje otiske prstiju kao sjajna.' },
  { id: 'tamna', ime: 'Antracit', grupa: 'front', nivo: '€€', vrsta: 'mat lak', a: 'boja', v: 'tamna', slika: 'p-tamna-blizu', opis: 'Skoro crna, ali topla. Gore uz nju ide orah.' },
  { id: 'kreda', ime: 'Kreda', grupa: 'front', nivo: '€', vrsta: 'melamin', a: 'boja', v: 'kreda', slika: 'p-bijela-blizu', opis: 'Najpovoljniji front. Lako se briše i dobro podnosi djecu.' },
  { id: 'kamen', ime: 'Svijetli kamen', grupa: 'ploca', nivo: '€€', vrsta: 'kompozitni kamen', a: 'ploca', v: 'kamen', slika: 'p-orah-blizu', opis: 'Tople žile na krem podlozi. Ne upija vino ni ulje.' },
  { id: 'travertin', ime: 'Travertin', grupa: 'ploca', nivo: '€€€', vrsta: 'keramika', a: 'ploca', v: 'travertin', slika: 'p-hrast-blizu', opis: 'Izgleda kao travertin, a podnosi vruću šerpu.' },
  { id: 'tamni', ime: 'Tamni kamen', grupa: 'ploca', nivo: '€€€', vrsta: 'kompozitni kamen', a: 'ploca', v: 'tamni', slika: 'p-tamna-blizu', opis: 'Mirna tamna površina. Mrve se vide, mrlje ne.' },
  { id: 'dekor', ime: 'Dekor hrasta', grupa: 'ploca', nivo: '€', vrsta: 'laminat', a: 'ploca', v: 'hrast', slika: 'p-bijela-blizu', opis: 'Izgled drveta za malu cijenu. Vrele posude idu na podmetač.' },
  { id: 'plocice', ime: 'Bijele pločice', grupa: 'zid', nivo: '€', vrsta: 'keramika, 5 × 26 cm', a: 'obloga', v: 'plocice', slika: 'p-plocice', opis: 'Uspravne, sjajne, svaka malo drugačija.' },
  { id: 'pod', ime: 'Hrastov pod', grupa: 'pod', nivo: '€€', vrsta: 'parket', a: 'pod', v: 'hrast', slika: 'p-maslinasta-jutro', opis: 'Prirodan ton, široke daske.' },
  { id: 'podtamni', ime: 'Tamni hrast', grupa: 'pod', nivo: '€€', vrsta: 'parket', a: 'pod', v: 'tamni', slika: 'p-podtamni', opis: 'Isti pod, tamno lužen. Spušta svjetlo u sobi.' },
]
export const GRUPE = { front: 'Frontovi', ploca: 'Radne ploče', zid: 'Zidna obloga', pod: 'Podovi' }
export const NIVO = { '€': 'povoljno', '€€': 'srednje', '€€€': 'skuplje' }
export const OBLICI = { zid: 'Jedan zid', L: 'L', U: 'U', paralelna: 'Paralelna', ostrvo: 'Sa ostrvom' }
const m = x => (x / 100).toFixed(2).replace('.', ',') + ' m'
export function staje(o, A, B) { // null = staje, inače razlog
  const siri = n => A < n ? `Treba zid od ${m(n)}, vaš je ${m(A)}.` : null, dublje = n => B < n ? `Treba dubina od ${m(n)}, kod vas je ${m(B)}.` : null
  return { zid: () => siri(180), L: () => siri(180) || dublje(180), U: () => siri(220) || dublje(180), paralelna: () => siri(180) || dublje(220), ostrvo: () => siri(270) || dublje(345) }[o]()
}
