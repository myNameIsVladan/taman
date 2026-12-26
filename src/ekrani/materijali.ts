// Materijali: Prostor ili Mreža, grupe, i uzorak koji se dodaje u kuhinju na kojoj kupac radi (FR-074, FR-075).
import { Istorija } from '../kuhinja/istorija.ts'
import type { Izbor, Kuhinja } from '../kuhinja/model.ts'
import { imeKuhinje } from '../nacrt/sadrzaj.ts'
import { ostava } from '../ponasanje/ostava.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni } from '../tekst/recenice.ts'
import { nadji, svi } from './dom.ts'
import { adresa, ogledna } from './ulaz.ts'

type Podatak = { id: string; grupa: 'boja' | 'ploca' | 'obloga' | 'pod' | 'zid' } & Record<
  'ime' | 'vrsta' | 'opis' | 'nivo',
  string
>
const j = (document.body.dataset.jezik ?? 'me') as Jezik
const T = tekst(j).mat
const prozor = nadji<HTMLDialogElement>('#uzorak')
const podaci: Podatak[] = JSON.parse(prozor.dataset.podaci ?? '[]')
const upit = new URLSearchParams(location.search)

/** U adresi ostaje šta se gleda, pa se link može poslati i vratiti nazad. */
const upisi = (k: string, v: string | null) => {
  if (v) upit.set(k, v)
  else upit.delete(k)
  const s = upit.toString()
  history.replaceState(null, '', location.pathname + (s ? `?${s}` : ''))
}
const pritisni = (red: HTMLElement[], izabran: (d: HTMLElement) => boolean) => {
  for (const d of red) d.setAttribute('aria-pressed', String(izabran(d)))
}

const prikazi = (v: string) => {
  pritisni(svi('[data-prikaz]'), (d) => d.dataset.prikaz === v)
  for (const e of svi('[data-pogled]')) e.hidden = e.dataset.pogled !== v
}
for (const d of svi('[data-prikaz]'))
  d.addEventListener('click', () => {
    const v = d.dataset.prikaz ?? 'prostor'
    prikazi(v)
    upisi('prikaz', v === 'mreza' ? v : null)
  })
const grupe = svi('button[data-grupa]')
for (const d of grupe)
  d.addEventListener('click', () => {
    pritisni(grupe, (x) => x === d)
    for (const e of svi('[data-m-grupa]')) e.hidden = !!d.dataset.grupa && e.dataset.mGrupa !== d.dataset.grupa
  })

/** Kad je kuhinja u jednoj boji, nova boja ide na sve frontove; u dvobojnoj samo na donje. */
const saMaterijalom = (k: Kuhinja, m: Podatak): Kuhinja => {
  const izbor: Izbor = { ...k.izbor, [m.grupa]: m.id }
  if (m.grupa === 'boja' && k.izbor.boja === k.izbor.bojaGore) izbor.bojaGore = m.id
  return { ...k, izbor }
}
let nova: Kuhinja | null = null
const kadar = (v: string) => {
  pritisni(svi('[data-kako]', prozor), (d) => d.dataset.kako === v)
  for (const e of svi('[data-kadar]', prozor)) e.classList.toggle('da', e.dataset.kadar === v)
}
for (const d of svi('[data-kako]', prozor)) d.addEventListener('click', () => kadar(d.dataset.kako ?? 'izbliza'))

function otvori(id: string) {
  const m = podaci.find((x) => x.id === id)
  if (!m) return
  nadji('#uz-ime').textContent = m.ime
  for (const f of ['opis', 'vrsta', 'nivo'] as const) nadji(`[data-${f}]`, prozor).textContent = m[f]
  const opisi: Record<string, string> = { izbliza: T.izbliza, kuhinja: T.naKuhinji, ruka: T.uRuci }
  for (const e of svi<HTMLImageElement>('[data-kadar]', prozor)) {
    e.src = `/slike/materijali/${e.dataset.kadar}/${id}.webp`
    e.alt = `${m.ime}, ${(opisi[e.dataset.kadar ?? ''] ?? '').toLowerCase()}`
  }
  const moja = Istorija.sacuvana(ostava())
  nova = saMaterijalom(moja ?? ogledna, m)
  nadji<HTMLAnchorElement>('[data-dodaj]').href = adresa(j, 'napravite', nova)
  nadji('[data-na]').textContent = popuni(moja ? T.uMoju : T.uOglednu, { kuhinja: imeKuhinje(moja ?? ogledna, j) })
  kadar('izbliza')
  upisi('m', id)
  if (!prozor.open) prozor.showModal()
}
for (const d of svi('[data-m]')) d.addEventListener('click', () => otvori(d.dataset.m ?? ''))
prozor.addEventListener('click', (e) => {
  if (e.target === prozor || (e.target as Element).closest('[data-zatvori]')) prozor.close()
})
// dodato se odmah pamti, pa sljedeći materijal ide u istu kuhinju
nadji('[data-dodaj]').addEventListener('click', () => {
  if (nova) new Istorija(nova, ostava()).promijeni(nova)
})
prozor.addEventListener('close', () => upisi('m', null))

prikazi(upit.get('prikaz') === 'mreza' ? 'mreza' : 'prostor')
const trazen = upit.get('m')
if (trazen) otvori(trazen)
