// Dva poziva ka OpenAI-ju, bez biblioteke. Ne upisuje ništa u dnevnik: ni poruke, ni fotografije, ni odgovore.
import { z } from 'zod'

const ADRESA = 'https://api.openai.com/v1'
export const MODEL = { slika: 'gpt-image-2.6-flare', tekst: 'gpt-6-luna' }
/** Dolara za milion tokena, isto što i milionitih dijelova dolara za jedan (cjenovnik 26. 12. 2026). */
const CIJENA = { tekst: { ulaz: 0.1, izlaz: 0.5 }, slika: { tekst: 5, slika: 8, izlaz: 30 } }
/** Najviše što jedan poziv može da košta; rezerviše se unaprijed. */
export const NAJVISE = { slika: 200_000, poruka: 10_000 }

/** cijena null: poziv je možda naplaćen, ali račun nije stigao. */
export class Neuspjeh extends Error {
  razlog: 'odbijeno' | 'nedostupno'
  cijena: number | null
  constructor(razlog: 'odbijeno' | 'nedostupno', cijena: number | null, detalj = '') {
    super(detalj || razlog)
    this.razlog = razlog
    this.cijena = cijena
  }
}
export type Mreza = typeof fetch
export type Veza = { kljuc: string; mreza?: Mreza }

async function posalji({ kljuc, mreza = fetch }: Veza, put: string, tijelo: object, ms: number): Promise<unknown> {
  let r: Response
  try {
    r = await mreza(ADRESA + put, {
      method: 'POST',
      headers: { authorization: `Bearer ${kljuc}`, 'content-type': 'application/json' },
      body: JSON.stringify(tijelo),
      signal: AbortSignal.timeout(ms),
    })
    if (r.ok) return await r.json()
  } catch (e) {
    const kod = ((e as Error).cause as { code?: string } | undefined)?.code
    // bez veze sa serverom ništa nije ni poslato
    throw new Neuspjeh('nedostupno', kod === 'ENOTFOUND' || kod === 'ECONNREFUSED' ? 0 : null, (e as Error).name)
  }
  const g = (await r.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null
  const kod = g?.error?.code ?? ''
  // poruka o pogrešnom ključu sadrži dio ključa, pa ne ide u dnevnik
  const detalj = `${r.status} ${kod} ${r.status === 401 ? '' : (g?.error?.message ?? '')}`.slice(0, 300)
  throw new Neuspjeh(kod === 'moderation_blocked' ? 'odbijeno' : 'nedostupno', 0, detalj)
}
export const uAdresu = (b: Uint8Array, vrsta = 'image/jpeg') =>
  `data:${vrsta};base64,${Buffer.from(b).toString('base64')}`

// ---------- slika ----------
const odgovorSlike = z.object({
  data: z.array(z.object({ b64_json: z.string().min(1) })).min(1),
  usage: z.object({
    input_tokens: z.number(),
    output_tokens: z.number(),
    input_tokens_details: z.object({ text_tokens: z.number(), image_tokens: z.number() }).optional(),
  }),
})
export async function napraviSliku(
  v: Veza,
  z_: { slike: Uint8Array[]; zahtjev: string; w: number; h: number },
): Promise<{ slika: string; cijena: number }> {
  const sirovo = await posalji(
    v,
    '/images/edits',
    {
      model: MODEL.slika,
      prompt: z_.zahtjev,
      images: z_.slike.map((b) => ({ image_url: uAdresu(b) })),
      size: `${z_.w}x${z_.h}`,
      quality: 'medium',
      output_format: 'webp',
      output_compression: 88,
      n: 1,
      store: false,
    },
    90_000,
  )
  const o = odgovorSlike.safeParse(sirovo)
  if (!o.success) throw new Neuspjeh('nedostupno', null, 'nepoznat oblik odgovora')
  const u = o.data.usage
  // bez podjele se sav ulaz računa po skupljoj, slikovnoj cijeni
  const { text_tokens, image_tokens } = u.input_tokens_details ?? { text_tokens: 0, image_tokens: u.input_tokens }
  const c = CIJENA.slika
  return {
    slika: o.data.data[0]?.b64_json ?? '',
    cijena: text_tokens * c.tekst + image_tokens * c.slika + u.output_tokens * c.izlaz,
  }
}

// ---------- tekst u zadatom obliku ----------
const odgovorTeksta = z.object({
  status: z.string(),
  output: z.array(
    z.looseObject({
      type: z.string(),
      content: z.array(z.looseObject({ type: z.string(), text: z.string().optional() })).optional(),
    }),
  ),
  usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }),
})
export type Poruka = { role: 'system' | 'user' | 'assistant'; content: string | object[] }

export async function pitaj<T>(
  v: Veza,
  p: {
    ime: string
    oblik: z.ZodType<T>
    poruke: Poruka[]
    najviseTokena: number
    napor: 'none' | 'low' | 'medium'
    ms?: number
  },
): Promise<{ odgovor: T; cijena: number }> {
  const sirovo = await posalji(
    v,
    '/responses',
    {
      model: MODEL.tekst,
      input: p.poruke,
      reasoning: { effort: p.napor },
      max_output_tokens: p.najviseTokena,
      store: false,
      text: { format: { type: 'json_schema', name: p.ime, strict: true, schema: sema(p.oblik) } },
    },
    p.ms ?? 20_000,
  )
  const o = odgovorTeksta.safeParse(sirovo)
  if (!o.success) throw new Neuspjeh('nedostupno', null, 'nepoznat oblik odgovora')
  const cijena = o.data.usage.input_tokens * CIJENA.tekst.ulaz + o.data.usage.output_tokens * CIJENA.tekst.izlaz
  const dijelovi = o.data.output.filter((x) => x.type === 'message').flatMap((x) => x.content ?? [])
  if (dijelovi.some((x) => x.type === 'refusal')) throw new Neuspjeh('odbijeno', cijena)
  const s = dijelovi.map((x) => (x.type === 'output_text' ? (x.text ?? '') : '')).join('')
  try {
    return { odgovor: p.oblik.parse(JSON.parse(s)), cijena }
  } catch {
    throw new Neuspjeh('nedostupno', cijena, `odgovor nije u zadatom obliku (${o.data.status})`)
  }
}
const sema = (o: z.ZodType) => {
  const { $schema: _, ...s } = z.toJSONSchema(o)
  return s
}
