/** Oznake šest kuhinja. Redoslijed ulazi u link: nove se dodaju samo na kraj. */
export const KUHINJE = ['bijela', 'maslinasta', 'tamna', 'plava', 'hrast', 'orah'] as const
export type OznakaKuhinje = (typeof KUHINJE)[number]
