import type { Firma } from './oblik.ts'

/** Izmišljena firma za demo. Za novu firmu mijenjaju se samo fajlovi u ovom folderu. */
export const firma: Firma = {
  ime: 'Taman',
  logo: null,
  bojaLinije: '#2B50C8',
  kontakt: { telefon: '+382 00 000 000', mejl: 'primjer@taman.example', adresa: 'Ogledna 1, Podgorica' },
  ogledna: true,
}
