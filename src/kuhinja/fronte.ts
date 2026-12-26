// Šta se vidi spreda na svakom elementu: isti frontovi za 3D, nacrt i krojnu listu. Mjere su milimetri od lijeve ivice i od poda.
import { JEDNO_KRILO, type VrstaDonjeg, type VrstaGornjeg } from './model.ts'

export type Otvaranje = 'ladica' | 'lijevo' | 'desno' | 'gore' | 'izvlacno' | 'poklopac' | 'fiksno' | 'rerna'
/** lijevo i desno kažu na kojoj su strani šarke, za onoga ko stoji ispred. */
export type Front = { x0: number; x1: number; y0: number; y1: number; tip: Otvaranje }

/** Zazor između dva fronta. */
export const ZAZOR = 3
export const DOLJE = 95
export const GORE = 862
/** Žlijeb između donje i gornje ladice. */
export const ZLIJEB = [465, 495] as const
/** Donja ivica gornje, plitke ladice. */
export const PLITKA = 693
export const RERNA_VISOKA = [864.5, 1456.5] as const
export const DNO_VISECIH = 1450
const NAPA = 52
const RERNA = 595

export type Uslovi = {
  /** Vrh visokih i visećih. */
  vrh: number
  /** Jedna vrata: na kojoj su strani šarke. */
  sarkaLijevo: boolean
  /** Vidljiva keramička sudopera zauzima gornji dio lica. */
  keramicka?: boolean
  /** Ugaoni element: sa koje strane je ugao. */
  ugaoDesno?: boolean
}

const krila = (w: number, y0: number, y1: number, lijevo: boolean): Front[] =>
  w > JEDNO_KRILO * 10
    ? [
        { x0: 0, x1: w / 2, y0, y1, tip: 'lijevo' },
        { x0: w / 2, x1: w, y0, y1, tip: 'desno' },
      ]
    : [{ x0: 0, x1: w, y0, y1, tip: lijevo ? 'lijevo' : 'desno' }]

export function frontoviDonjeg(vrsta: VrstaDonjeg, cm: number, u: Uslovi): Front[] {
  const w = cm * 10
  const cijeli = (y0: number, y1: number, tip: Otvaranje, x0 = 0, x1 = w): Front => ({ x0, x1, y0, y1, tip })
  switch (vrsta) {
    case 'ladice':
    case 'ploca':
      return [cijeli(DOLJE, ZLIJEB[0], 'ladica'), cijeli(ZLIJEB[1], GORE, 'ladica')]
    case 'tri-ladice':
      return [cijeli(DOLJE, ZLIJEB[0], 'ladica'), cijeli(ZLIJEB[1], PLITKA, 'ladica'), cijeli(PLITKA, GORE, 'ladica')]
    case 'ladica-vrata':
      return [...krila(w, DOLJE, PLITKA - 30, u.sarkaLijevo), cijeli(PLITKA, GORE, 'ladica')]
    case 'vrata':
      return krila(w, DOLJE, GORE, u.sarkaLijevo)
    case 'sudopera':
      return krila(w, DOLJE, u.keramicka ? 655 : GORE, u.sarkaLijevo)
    case 'flase':
    case 'otpad':
      return [cijeli(DOLJE, GORE, 'izvlacno')]
    case 'masina':
      return [cijeli(DOLJE, GORE, 'poklopac')]
    case 'popuna':
      return [cijeli(DOLJE, GORE, 'fiksno')]
    case 'ploca-rerna': {
      const [a, b] = [(w - RERNA) / 2, (w + RERNA) / 2]
      const strane = a > 30 ? [cijeli(DOLJE, GORE, 'fiksno', 0, a), cijeli(DOLJE, GORE, 'fiksno', b, w)] : []
      return [...strane, cijeli(DOLJE, 262, 'ladica', a, b), cijeli(265, GORE, 'rerna', a, b)]
    }
    case 'ugaoni':
      return [u.ugaoDesno ? cijeli(DOLJE, GORE, 'lijevo', 0, w - 600) : cijeli(DOLJE, GORE, 'desno', 600, w)]
    case 'rerna':
      return [
        ...krila(w, DOLJE, GORE, u.sarkaLijevo),
        cijeli(...RERNA_VISOKA, 'rerna'),
        ...krila(w, 1459, u.vrh, u.sarkaLijevo),
      ]
    case 'izvlacna':
      return [cijeli(DOLJE, GORE, 'izvlacno'), cijeli(GORE, u.vrh, 'izvlacno')]
    case 'frizider':
    case 'ostava':
    case 'metle':
      return [...krila(w, DOLJE, GORE, u.sarkaLijevo), ...krila(w, GORE, u.vrh, u.sarkaLijevo)]
    case 'police':
    case 'praznina':
      return []
  }
}
export function frontoviGornjeg(vrsta: VrstaGornjeg, cm: number, u: Uslovi): Front[] {
  const w = cm * 10
  const D = DNO_VISECIH
  switch (vrsta) {
    case 'viseci':
      return krila(w, D, u.vrh, u.sarkaLijevo)
    case 'napa':
      return krila(w, D + NAPA, u.vrh, u.sarkaLijevo)
    case 'podizna': {
      // jedna cijela vrata bi bila preteška za podizanje
      const s = Math.round((D + u.vrh) / 2)
      return [
        { x0: 0, x1: w, y0: D, y1: s, tip: 'gore' },
        { x0: 0, x1: w, y0: s, y1: u.vrh, tip: 'gore' },
      ]
    }
    case 'ugaoni':
      return [
        u.ugaoDesno
          ? { x0: 0, x1: w - 375, y0: D, y1: u.vrh, tip: 'lijevo' }
          : { x0: 375, x1: w, y0: D, y1: u.vrh, tip: 'desno' },
      ]
    case 'popuna':
      return [{ x0: 0, x1: w, y0: D, y1: u.vrh, tip: 'fiksno' }]
    case 'police-gore':
    case 'praznina':
      return []
  }
}

/** Donje ivice pokretnih i stalnih polica, od poda. */
export function policeDonjeg(vrsta: VrstaDonjeg, cm: number, vrh: number): number[] {
  if (vrsta === 'vrata' || vrsta === 'ugaoni') return [480]
  if (vrsta === 'ladica-vrata') return [360]
  if (vrsta === 'police') return cm < 25 ? [360, 630] : [480]
  if (vrsta === 'ostava') return [450, 850, 1200, 1550, 1950].filter((y) => y < vrh - 150)
  if (vrsta === 'metle') return [1950].filter((y) => y < vrh - 150)
  if (vrsta === 'rerna') return [450, 1900].filter((y) => y < vrh - 150)
  return []
}
export const policeGornjeg = (vrsta: VrstaGornjeg, vrh: number): number[] =>
  vrsta === 'popuna' || vrsta === 'praznina' || vrsta === 'podizna' ? [] : [1780, 2100].filter((y) => y < vrh - 150)
