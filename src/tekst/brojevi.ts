// Brojevi, mjere i cijene po jeziku; isto na ekranu, u PDF-u i u rečenicama.
import type { Jezik } from './index.ts'

export const brojevi = (j: Jezik) => {
  const [hiljade, zarez] = j === 'me' ? ['.', ','] : [',', '.']
  const broj = (x: number) =>
    Math.round(x)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, hiljade)
  const evra = (x: number) => (j === 'me' ? `${broj(x)} €` : `€${broj(x)}`)
  return {
    broj,
    evra,
    /** 335 cm je „3,35 m“. */
    metar: (cm: number) => `${(cm / 100).toFixed(2).replace('.', zarez)} m`,
    raspon: (c: { od: number; do: number }) =>
      j === 'me' ? `${broj(c.od)}–${broj(c.do)} €` : `€${broj(c.od)}–${broj(c.do)}`,
    /** 2027-01-01 je „1. 1. 2027“. */
    datum(iso: string) {
      const [g = '', m = '', d = ''] = iso.split('-').map((x) => String(Number(x)))
      if (j === 'me') return `${d}. ${m}. ${g}`
      return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      })
    },
    /** Razlika sa znakom; „isto“ ispisuje pozivalac. */
    razlika: (x: number) => `${x > 0 ? '+' : '−'}${evra(Math.abs(x))}`,
  }
}

/** Oblici riječi „jedan|dva do četiri|pet i više“, odvojeni uspravnom crtom. */
export const uzBroj = (j: Jezik, n: number, oblici: string) => {
  const [jedan = '', nekoliko = jedan, mnogo = nekoliko] = oblici.split('|')
  if (j === 'en') return n === 1 ? jedan : mnogo
  const [d, s] = [n % 10, n % 100]
  if (d === 1 && s !== 11) return jedan
  return d >= 2 && d <= 4 && (s < 12 || s > 14) ? nekoliko : mnogo
}
