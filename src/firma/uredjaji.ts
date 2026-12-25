import type { Oprema } from './oblik.ts'

/** Oblici fronta, otvaranje, sudopere, slavine i uređaji bez marke. */
export const oprema: Oprema = {
  front: [
    { id: 'ravni', ime: { me: 'Ravni', en: 'Flat' }, uPonudi: true },
    { id: 'ramovani', ime: { me: 'Ramovani', en: 'Framed' }, uPonudi: true },
    { id: 'rebrasti', ime: { me: 'Rebrasti', en: 'Ribbed' }, uPonudi: true },
    { id: 'staklo', ime: { me: 'Staklo sa svjetlom', en: 'Glass with light' }, uPonudi: true },
  ],
  rucka: [
    { id: 'zlijeb', ime: { me: 'Žlijeb, bez ručke', en: 'Groove, no handle' }, uPonudi: true },
    { id: 'crna', ime: { me: 'Crna ručka', en: 'Black handle' }, uPonudi: true },
    { id: 'mesing', ime: { me: 'Mesingana ručka', en: 'Brass handle' }, uPonudi: true },
  ],
  sudopera: [
    { id: 'podgradna', ime: { me: 'Ispod ploče, jedno korito', en: 'Undermount, single bowl' }, uPonudi: true },
    { id: 'dvostruka', ime: { me: 'Dva korita', en: 'Double bowl' }, uPonudi: true },
    { id: 'keramicka', ime: { me: 'Keramička, vidljiva', en: 'Ceramic, exposed' }, uPonudi: true },
  ],
  slavina: [
    { id: 'bronza', ime: { me: 'Bronza', en: 'Bronze' }, uPonudi: true },
    { id: 'crna', ime: { me: 'Crna', en: 'Black' }, uPonudi: true },
    { id: 'celik', ime: { me: 'Čelik', en: 'Steel' }, uPonudi: true },
  ],
  uredjaji: [
    { id: 'frizider', ime: { me: 'Ugradni frižider', en: 'Built-in fridge' }, sirina: 60, visina: 178 },
    { id: 'rerna', ime: { me: 'Rerna', en: 'Oven' }, sirina: 60, visina: 60 },
    { id: 'ploca', ime: { me: 'Ploča za kuvanje', en: 'Hob' }, sirina: 60, visina: 5 },
    { id: 'napa', ime: { me: 'Napa', en: 'Extractor' }, sirina: 60, visina: 30 },
    { id: 'masina', ime: { me: 'Mašina za suđe', en: 'Dishwasher' }, sirina: 60, visina: 82 },
  ],
  klase: [
    { id: 'osnovna', ime: { me: 'Osnovna', en: 'Basic' } },
    { id: 'srednja', ime: { me: 'Srednja', en: 'Mid-range' } },
    { id: 'visoka', ime: { me: 'Visoka', en: 'High-end' } },
  ],
}
