import { firma } from '../firma/firma.ts'
import { en } from './en.ts'
import { me } from './me.ts'

export type Tekst = typeof me
export type Jezik = 'me' | 'en'
export const JEZICI: Jezik[] = ['me', 'en']

const uvrsti = <T>(x: T): T =>
  (typeof x === 'string'
    ? x.replaceAll('{ime}', firma.ime)
    : Object.fromEntries(Object.entries(x as object).map(([k, v]) => [k, uvrsti(v)]))) as T

const sve: Record<Jezik, Tekst> = { me: uvrsti(me), en: uvrsti(en) }
export const tekst = (j: Jezik) => sve[j]

/** Adresa stranice na jeziku: put('en', 'kuhinje') je /en/kuhinje, put('me') je / */
export const put = (j: Jezik, stranica = '') => `/${[j === 'me' ? '' : j, stranica].filter(Boolean).join('/')}`

/** Za getStaticPaths u [...jezik] stranicama. */
export const putanjeJezika = () => JEZICI.map((j) => ({ params: { jezik: j === 'me' ? undefined : j }, props: { j } }))
