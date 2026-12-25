// Šta staje u ladice; isti broj se crta u 3D-u i ispisuje (FR-051).
export type Sadrzaj = 'tanjiri' | 'serpe' | 'pribor'
export type Staje = { tanjiri?: number; cinije?: number; serpe?: number; pribor?: number }

export function staje(vrsta: Sadrzaj, cm: number): Staje {
  if (vrsta === 'tanjiri') {
    const n = Math.floor((cm / 100 - 0.07) / 0.27)
    return { tanjiri: n * 6, cinije: n * 3 }
  }
  if (vrsta === 'serpe') return { serpe: Math.max(1, Math.floor((cm / 100 - 0.07) / 0.25)) }
  return { pribor: Math.max(1, Math.floor((cm / 100 - 0.06) / 0.08)) * 6 }
}
/** Donja pa gornja ladica za širinu elementa u cm. */
export const redLadica = (cm: number): Sadrzaj[] => (cm >= 60 ? ['serpe', 'tanjiri'] : ['serpe', 'pribor'])
export const uLadicama = (cm: number): Staje => Object.assign({}, ...redLadica(cm).map((v) => staje(v, cm)))
