// Brojač AI potrošnje u jednom fajlu (FR-083). Prije poziva rezerviše se najveća cijena, poslije se upisuje stvarna.
// Sve je sinhrono u jednom procesu, pa dva istovremena poziva ne mogu zajedno preći limit.
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { z } from 'zod'

export const DNEVNO = { slike: 2, poruke: 10, citanja: 5 } as const
/** Neuspio pokušaj se kupcu ne računa, ali ga mi platimo; poslije ovoliko dnevno se staje. */
const NEUSPJEHA = 6
export type Vrsta = keyof typeof DNEVNO
export type Puno = { greska: 'dnevni_limit' | 'mjesecni_limit'; kada: string }
/** Iznosi su u milionitim dijelovima dolara. null: ne zna se da li je naplaćeno, pa se računa najviša cijena. */
export type Rezervacija = { uspjelo(cijena: number): void; nijeUspjelo(cijena: number | null): void }

const broj = z.number().int().nonnegative()
const oblik = z.object({
  mjesec: z.string(),
  potroseno: broj,
  rezervisano: broj,
  dan: z.string(),
  so: z.string(),
  posjetioci: z.record(z.string(), z.object({ slike: broj, poruke: broj, citanja: broj.default(0), neuspjeha: broj })),
})
type Stanje = z.infer<typeof oblik>

const danas = (d: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Podgorica' }).format(d)
const iso = (g: number, m: number, d: number) => new Date(Date.UTC(g, m, d)).toISOString().slice(0, 10)

export class Limit {
  #s: Stanje | null = null
  #fajl: string
  #najvise: number
  #sada: () => Date
  constructor(fajl: string, dolara: number, sada = () => new Date()) {
    this.#fajl = fajl
    this.#najvise = Math.round(dolara * 1e6)
    this.#sada = sada
  }

  #stanje(): Stanje {
    const dan = danas(this.#sada())
    if (!this.#s) {
      if (existsSync(this.#fajl)) {
        this.#s = oblik.parse(JSON.parse(readFileSync(this.#fajl, 'utf8')))
        // poziv koji je prekinulo gašenje servera možda je naplaćen
        this.#s.potroseno += this.#s.rezervisano
        this.#s.rezervisano = 0
      } else this.#s = { mjesec: '', potroseno: 0, rezervisano: 0, dan: '', so: '', posjetioci: {} }
    }
    const s = this.#s
    if (s.dan !== dan) Object.assign(s, { dan, so: randomBytes(16).toString('hex'), posjetioci: {} })
    if (s.mjesec !== dan.slice(0, 7)) Object.assign(s, { mjesec: dan.slice(0, 7), potroseno: 0, rezervisano: 0 })
    return s
  }
  #upisi() {
    mkdirSync(dirname(this.#fajl), { recursive: true })
    writeFileSync(`${this.#fajl}.novo`, JSON.stringify(this.#s))
    renameSync(`${this.#fajl}.novo`, this.#fajl)
  }
  #ko(adresa: string) {
    const s = this.#stanje()
    const otisak = createHash('sha256')
      .update(s.so + adresa)
      .digest('base64url')
      .slice(0, 22)
    return { otisak, ima: s.posjetioci[otisak] ?? { slike: 0, poruke: 0, citanja: 0, neuspjeha: 0 } }
  }

  get potroseno() {
    return this.#stanje().potroseno
  }
  imaNovca(cijena: number) {
    const s = this.#stanje()
    return s.potroseno + s.rezervisano + cijena <= this.#najvise
  }
  /** Koliko je posjetiocu ostalo danas. */
  stanje(adresa: string): Record<Vrsta, number> {
    const { ima } = this.#ko(adresa)
    const jos = (v: Vrsta) => (ima.neuspjeha >= NEUSPJEHA ? 0 : Math.max(0, DNEVNO[v] - ima[v]))
    return { slike: jos('slike'), poruke: jos('poruke'), citanja: jos('citanja') }
  }
  sljedeciDan() {
    const [g = 0, m = 1, d = 1] = this.#stanje().dan.split('-').map(Number)
    return iso(g, m - 1, d + 1)
  }
  sljedeciMjesec() {
    const [g = 0, m = 1] = this.#stanje().mjesec.split('-').map(Number)
    return iso(g, m, 1)
  }

  rezervisi(vrsta: Vrsta, adresa: string, najvise: number): Rezervacija | Puno {
    const s = this.#stanje()
    if (!this.stanje(adresa)[vrsta]) return { greska: 'dnevni_limit', kada: this.sljedeciDan() }
    if (!this.imaNovca(najvise)) return { greska: 'mjesecni_limit', kada: this.sljedeciMjesec() }
    const { otisak, ima } = this.#ko(adresa)
    const { dan, mjesec } = s
    s.posjetioci[otisak] = { ...ima, [vrsta]: ima[vrsta] + 1 }
    s.rezervisano += najvise
    this.#upisi()
    let zavrseno = false
    const zavrsi = (cijena: number, uspjelo: boolean) => {
      if (zavrseno) return
      zavrseno = true
      const t = this.#stanje()
      if (t.mjesec === mjesec) t.rezervisano -= najvise
      t.potroseno += Math.ceil(cijena)
      const p = t.dan === dan && t.posjetioci[otisak]
      if (p && !uspjelo) {
        p[vrsta]--
        if (cijena) p.neuspjeha++
      }
      this.#upisi()
    }
    return {
      uspjelo: (cijena) => zavrsi(cijena, true),
      nijeUspjelo: (cijena) => zavrsi(cijena ?? najvise, false),
    }
  }
}
