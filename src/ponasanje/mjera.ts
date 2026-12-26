// Kupac mjeru piše kako je navikao: 420, 4,2, „3,5 m“ ili 4200 mm. Sajt uvijek računa u cijelim centimetrima.

/** Centimetri iz upisa, ili NaN. Bez jedinice su metri kad ima decimale, a kad je „cio“ i kad je broj manji od 10. */
export function uCentimetre(upis: string, cio = false): number {
  const m = upis
    .trim()
    .toLowerCase()
    .match(/^(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?\.?$/)
  if (!m) return Number.NaN
  const x = Number((m[1] ?? '').replace(',', '.'))
  const jedinica = m[2] ?? (x < 10 && (cio || /[.,]/.test(m[1] ?? '')) ? 'm' : 'cm')
  return Math.round(jedinica === 'm' ? x * 100 : jedinica === 'mm' ? x / 10 : x)
}

/** Iznos u evrima iz „5000“, „5.000 €“, „5 000“ ili „5000,00“; bez brojeva je NaN. */
export function uEvre(upis: string): number {
  const s = upis.trim().replace(/[.,]\d{1,2}(?=\D*$)/, '')
  return Number(s.replace(/\D/g, '') || Number.NaN)
}
