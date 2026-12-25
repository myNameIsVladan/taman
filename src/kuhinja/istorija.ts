// „Vrati“ i „Ponovi“, i posljednja kuhinja zapamćena u uređaju posjetioca (FR-064). Kad čuvanje nije dozvoljeno, sve ostalo radi.
import { procitaj, zapisi } from './link.ts'
import type { Kuhinja } from './model.ts'

export type Ostava = Pick<Storage, 'getItem' | 'setItem'>
const KLJUC = 'kuhinja'
const NAJVISE = 50

export class Istorija {
  sada: Kuhinja
  #nazad: Kuhinja[] = []
  #naprijed: Kuhinja[] = []
  #spoj: string | null = null
  #ostava: Ostava | null

  constructor(pocetna: Kuhinja, ostava: Ostava | null) {
    this.sada = pocetna
    this.#ostava = ostava
  }
  get imaVrati() {
    return this.#nazad.length > 0
  }
  get imaPonovi() {
    return this.#naprijed.length > 0
  }
  /** spoj: isto ime dok traje jedno povlačenje, pa se cijelo povlačenje vraća odjednom. */
  promijeni(k: Kuhinja, spoj: string | null = null) {
    if (!(spoj && spoj === this.#spoj)) {
      this.#nazad.push(this.sada)
      if (this.#nazad.length > NAJVISE) this.#nazad.shift()
    }
    this.#spoj = spoj
    this.#naprijed = []
    this.#postavi(k)
  }
  vrati(): Kuhinja | null {
    return this.#idi(this.#nazad, this.#naprijed)
  }
  ponovi(): Kuhinja | null {
    return this.#idi(this.#naprijed, this.#nazad)
  }
  #idi(iz: Kuhinja[], u: Kuhinja[]) {
    const k = iz.pop()
    if (!k) return null
    u.push(this.sada)
    this.#spoj = null
    this.#postavi(k)
    return k
  }
  #postavi(k: Kuhinja) {
    this.sada = k
    try {
      this.#ostava?.setItem(KLJUC, zapisi(k))
    } catch {
      this.#ostava = null
    }
  }

  static sacuvana(ostava: Ostava | null): Kuhinja | null {
    try {
      const r = procitaj(ostava?.getItem(KLJUC) ?? '')
      return 'kuhinja' in r ? r.kuhinja : null
    } catch {
      return null
    }
  }
}
