// Čitanje JPEG-a bez biblioteke: mjere slike i skriveni podaci (lokacija, uređaj). Isto u pregledaču i na serveru (FR-081).
const SOI = 0xd8
const SOS = 0xda
type Dio = { oznaka: number; od: number; do: number }

/** Zaglavlja do početka same slike; null kad fajl nije ispravan JPEG. */
function dijelovi(b: Uint8Array): { zaglavlja: Dio[]; slika: number } | null {
  if (b[0] !== 0xff || b[1] !== SOI) return null
  const zaglavlja: Dio[] = []
  let i = 2
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null
    const oznaka = b[i + 1] as number
    if (oznaka === 0xff) {
      i++
      continue
    }
    if (oznaka === SOS) return { zaglavlja, slika: i }
    const duzina = ((b[i + 2] as number) << 8) | (b[i + 3] as number)
    if (duzina < 2 || i + 2 + duzina > b.length) return null
    zaglavlja.push({ oznaka, od: i, do: i + 2 + duzina })
    i += 2 + duzina
  }
  return null
}
/** Ostaju samo JFIF (APP0), boje (APP2) i Adobe (APP14); sve drugo može da nosi podatke o mjestu ili uređaju. */
const skriveno = (o: number) => (o >= 0xe0 && o <= 0xef && o !== 0xe0 && o !== 0xe2 && o !== 0xee) || o === 0xfe
const okvirSlike = (o: number) => o >= 0xc0 && o <= 0xcf && o !== 0xc4 && o !== 0xc8 && o !== 0xcc

export function procitajJpeg(b: Uint8Array): { sirina: number; visina: number; skriveno: boolean } | null {
  const d = dijelovi(b)
  const o = d?.zaglavlja.find((x) => okvirSlike(x.oznaka))
  if (!d || !o || o.do - o.od < 9) return null
  const dva = (i: number) => ((b[i] as number) << 8) | (b[i + 1] as number)
  const [visina, sirina] = [dva(o.od + 5), dva(o.od + 7)]
  if (!sirina || !visina) return null
  return { sirina, visina, skriveno: d.zaglavlja.some((x) => skriveno(x.oznaka)) }
}
/** Ista slika bez skrivenih podataka; ne sažima se ponovo. */
export function bezPodataka(b: Uint8Array): Uint8Array<ArrayBuffer> {
  const d = dijelovi(b)
  if (!d) return new Uint8Array(b)
  const komadi = [
    b.subarray(0, 2),
    ...d.zaglavlja.filter((x) => !skriveno(x.oznaka)).map((x) => b.subarray(x.od, x.do)),
    b.subarray(d.slika),
  ]
  const r = new Uint8Array(komadi.reduce((s, x) => s + x.length, 0))
  let i = 0
  for (const x of komadi) {
    r.set(x, i)
    i += x.length
  }
  return r
}

export const NAJVISE = { strana: 1536, bajtova: 3_000_000 }
/** Mjere koje AI prima: duža strana 1536, obje djeljive sa 16, i ne duže od 2 : 1. Višak se odsiječe sa ivica. */
export function mjereZaSlanje(w: number, h: number) {
  const odnos = Math.min(2, Math.max(0.5, w / h))
  const na16 = (x: number) => Math.round(x / 16) * 16
  const [W, H] =
    odnos >= 1 ? [NAJVISE.strana, na16(NAJVISE.strana / odnos)] : [na16(NAJVISE.strana * odnos), NAJVISE.strana]
  // isječak iz sredine sa istim odnosom kao rezultat
  const s = Math.min(w / W, h / H)
  return { w: W, h: H, x: (w - W * s) / 2, y: (h - H * s) / 2, iw: W * s, ih: H * s }
}
