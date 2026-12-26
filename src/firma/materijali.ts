import type { Materijal } from './oblik.ts'

const lak = { me: 'mat lak', en: 'matt lacquer' }
const furnir = { me: 'furnir', en: 'wood veneer' }
const kompozit = { me: 'kompozitni kamen', en: 'engineered stone' }
const keramika = { me: 'keramika', en: 'ceramic' }
const parket = { me: 'parket', en: 'wood flooring' }
const boja = { me: 'boja za zid', en: 'wall paint' }

export const materijali: Materijal[] = [
  // boje fronta
  {
    id: 'orah',
    ime: { me: 'Orah', en: 'Walnut' },
    grupa: 'boja',
    vrsta: furnir,
    nivo: 3,
    uPonudi: true,
    opis: {
      me: 'Pravo drvo, jedno stablo preko svih frontova. S godinama malo posvijetli.',
      en: 'Real wood, one tree across every front. It lightens a little over the years.',
    },
  },
  {
    id: 'hrast',
    ime: { me: 'Svijetli hrast', en: 'Light oak' },
    grupa: 'boja',
    vrsta: furnir,
    nivo: 3,
    uPonudi: true,
    opis: {
      me: 'Pravo drvo, sitnih pora. Uz bijeli zid ostaje mirno.',
      en: 'Real wood with a fine grain. Calm against a white wall.',
    },
  },
  {
    id: 'plava',
    ime: { me: 'Plava', en: 'Blue' },
    grupa: 'boja',
    vrsta: lak,
    nivo: 3,
    uPonudi: true,
    opis: { me: 'Prigušena plava koja ne umara.', en: 'A muted blue that is easy to live with.' },
  },
  {
    id: 'maslina',
    ime: { me: 'Maslinasta', en: 'Olive' },
    grupa: 'boja',
    vrsta: lak,
    nivo: 2,
    uPonudi: true,
    opis: {
      me: 'Mat površina koja ne pokazuje otiske prstiju kao sjajna.',
      en: 'A matt surface that shows fewer fingerprints than gloss.',
    },
  },
  {
    id: 'antracit',
    ime: { me: 'Antracit', en: 'Anthracite' },
    grupa: 'boja',
    vrsta: lak,
    nivo: 2,
    uPonudi: true,
    opis: { me: 'Skoro crna, ali topla. Gore uz nju ide orah.', en: 'Almost black, but warm. Walnut suits it above.' },
  },
  {
    id: 'kreda',
    ime: { me: 'Kreda', en: 'Chalk' },
    grupa: 'boja',
    vrsta: { me: 'melamin', en: 'melamine' },
    nivo: 1,
    uPonudi: true,
    opis: {
      me: 'Najpovoljniji front. Lako se briše i dobro podnosi djecu.',
      en: 'The most affordable front. Wipes clean and copes well with children.',
    },
  },
  // radne ploče
  {
    id: 'kamen',
    ime: { me: 'Svijetli kamen', en: 'Light stone' },
    grupa: 'ploca',
    vrsta: kompozit,
    nivo: 2,
    uPonudi: true,
    opis: {
      me: 'Tople žile na krem podlozi. Ne upija vino ni ulje.',
      en: 'Warm veins on a cream ground. Does not absorb wine or oil.',
    },
  },
  {
    id: 'travertin',
    ime: { me: 'Travertin', en: 'Travertine' },
    grupa: 'ploca',
    vrsta: keramika,
    nivo: 3,
    uPonudi: true,
    opis: {
      me: 'Izgleda kao travertin, a podnosi vruću šerpu.',
      en: 'Looks like travertine and takes a hot pan.',
    },
  },
  {
    id: 'tamni',
    ime: { me: 'Tamni kamen', en: 'Dark stone' },
    grupa: 'ploca',
    vrsta: kompozit,
    nivo: 3,
    uPonudi: true,
    opis: {
      me: 'Mirna tamna površina. Mrve se vide, mrlje ne.',
      en: 'A calm dark surface. Crumbs show, stains do not.',
    },
  },
  {
    id: 'dekor',
    ime: { me: 'Dekor hrasta', en: 'Oak decor' },
    grupa: 'ploca',
    vrsta: { me: 'laminat', en: 'laminate' },
    nivo: 1,
    uPonudi: true,
    opis: {
      me: 'Izgled drveta za malu cijenu. Vrele posude idu na podmetač.',
      en: 'The look of wood at a low price. Hot pots need a trivet.',
    },
  },
  // zidne obloge
  {
    id: 'obloga-kamen',
    ime: { me: 'Svijetli kamen', en: 'Light stone' },
    grupa: 'obloga',
    vrsta: kompozit,
    nivo: 2,
    uPonudi: true,
    opis: { me: 'Isti kamen kao na ploči, bez fuge.', en: 'The same stone as the worktop, with no joints.' },
  },
  {
    id: 'obloga-travertin',
    ime: { me: 'Travertin', en: 'Travertine' },
    grupa: 'obloga',
    vrsta: keramika,
    nivo: 3,
    uPonudi: true,
    opis: { me: 'Topla ploča od poda visećih do radne ploče.', en: 'One warm slab from worktop to wall units.' },
  },
  {
    id: 'obloga-tamni',
    ime: { me: 'Tamni kamen', en: 'Dark stone' },
    grupa: 'obloga',
    vrsta: kompozit,
    nivo: 3,
    uPonudi: true,
    opis: { me: 'Traži svjetlo ispod visećih.', en: 'Needs light under the wall units.' },
  },
  {
    id: 'plocice',
    ime: { me: 'Bijele pločice', en: 'White tiles' },
    grupa: 'obloga',
    vrsta: { me: 'keramika, 5 × 26 cm', en: 'ceramic, 5 × 26 cm' },
    nivo: 1,
    uPonudi: true,
    opis: { me: 'Uspravne, sjajne, svaka malo drugačija.', en: 'Upright and glossy, each slightly different.' },
  },
  {
    id: 'obloga-dekor',
    ime: { me: 'Dekor hrasta', en: 'Oak decor' },
    grupa: 'obloga',
    vrsta: { me: 'laminat', en: 'laminate' },
    nivo: 1,
    uPonudi: true,
    opis: {
      me: 'Isto drvo kao na radnoj ploči. Lako se briše.',
      en: 'The same wood as the worktop. Wipes clean.',
    },
  },
  // podovi
  {
    id: 'pod-hrast',
    ime: { me: 'Hrastov pod', en: 'Oak floor' },
    grupa: 'pod',
    vrsta: parket,
    nivo: 2,
    uPonudi: true,
    opis: { me: 'Prirodan ton, široke daske.', en: 'Natural tone, wide boards.' },
  },
  {
    id: 'pod-tamni',
    ime: { me: 'Tamni hrast', en: 'Dark oak' },
    grupa: 'pod',
    vrsta: parket,
    nivo: 2,
    uPonudi: true,
    opis: {
      me: 'Isti pod, tamno lužen. Spušta svjetlo u sobi.',
      en: 'The same floor, stained dark. It dims the room.',
    },
  },
  {
    id: 'pod-sivi',
    ime: { me: 'Sivi hrast', en: 'Grey oak' },
    grupa: 'pod',
    vrsta: parket,
    nivo: 2,
    uPonudi: true,
    opis: { me: 'Hladniji ton uz bijele i plave frontove.', en: 'A cooler tone for white and blue fronts.' },
  },
  // boje zida
  {
    id: 'zid-bijela',
    ime: { me: 'Bijela', en: 'White' },
    grupa: 'zid',
    vrsta: boja,
    nivo: 1,
    uPonudi: true,
    opis: { me: 'Vraća najviše svjetla.', en: 'Reflects the most light.' },
  },
  {
    id: 'zid-pijesak',
    ime: { me: 'Pijesak', en: 'Sand' },
    grupa: 'zid',
    vrsta: boja,
    nivo: 1,
    uPonudi: true,
    opis: { me: 'Topla i mirna.', en: 'Warm and quiet.' },
  },
  {
    id: 'zid-siva',
    ime: { me: 'Siva', en: 'Grey' },
    grupa: 'zid',
    vrsta: boja,
    nivo: 1,
    uPonudi: true,
    opis: { me: 'Hladnija, uz drvo i kamen.', en: 'Cooler, with wood and stone.' },
  },
  {
    id: 'zid-zelena',
    ime: { me: 'Zelena', en: 'Green' },
    grupa: 'zid',
    vrsta: boja,
    nivo: 1,
    uPonudi: true,
    opis: { me: 'Blijeda, uz svijetle frontove.', en: 'Pale, with light fronts.' },
  },
]
