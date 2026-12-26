// Zid i kuhinja sa slike, obje po želji: uvijek prvo slika, pa 3D i konfigurator po želji (US8, US11, FR-089).
import { snimi } from '../3d/snimi.ts'
import { cijena, type Polje } from '../kuhinja/cijena.ts'
import { Istorija } from '../kuhinja/istorija.ts'
import { procitaj, zapisi } from '../kuhinja/link.ts'
import type { Kuhinja, Niz } from '../kuhinja/model.ts'
import { ZID_SA_SLIKE } from '../kuhinja/sa-slike.ts'
import { nizNa, promijeniDuzinu } from '../kuhinja/uredi.ts'
import { imeIzbora, imeKuhinje } from '../nacrt/sadrzaj.ts'
import { zahtjevZaSliku } from '../nacrt/zahtjev.ts'
import { crtajZid } from '../nacrt/zid.ts'
import { pripremi, pripremiRender, redom } from '../ponasanje/fotografija.ts'
import { javi } from '../ponasanje/javi.ts'
import { uCentimetre } from '../ponasanje/mjera.ts'
import { ostava } from '../ponasanje/ostava.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni, recenice } from '../tekst/recenice.ts'
import { kada, type StanjeAi, stanjeAi } from './ai.ts'
import { el, nadji, svi, ucrtaj } from './dom.ts'
import { adresa, izLinka, kopiraj, ogledna } from './ulaz.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const t = tekst(j)
const [T, F] = [t.slk, t.foto]
const b = brojevi(j)
const r = recenice(j)

// ---------- kuhinja iz konfiguratora ----------
const link = izLinka(j)
const sacuvana = link?.k ?? Istorija.sacuvana(ostava())
const k = sacuvana ?? ogledna
if (link?.poruka) javi(link.poruka)
nadji<HTMLAnchorElement>('[data-promijenite]').href = adresa(j, 'napravite', k)
/** Niz na koji se odnosi upisana dužina: najduži uz zid. */
const glavni = (x: Kuhinja) =>
  x.nizovi.filter((n) => n.mjesto !== 'ostrvo').reduce((a, n) => (n.duzina > a.duzina ? n : a)) as Niz
/** Kuhinja na zidu te dužine; ona koja ne može da stane ostaje kakva je bila. */
function naZid(L: number | null): Kuhinja {
  if (L === null) return k
  const n = glavni(k)
  const d = promijeniDuzinu(k, n.mjesto, L)
  return 'kuhinja' in d && nizNa(d.kuhinja, n.mjesto)?.duzina === L ? d.kuhinja : k
}

/** Slika iz 3D-a; ista kuhinja se snima jednom. */
let render: { zapis: string; slika: Promise<string | null> } | null = null
function slikaKuhinje(x: Kuhinja) {
  const zapis = zapisi(x)
  if (render?.zapis === zapis) return render.slika
  let a: string | null = null
  const gotovo = (s: string) => {
    a = s
  }
  const slika = snimi(nadji('[data-scena]'), [{ kuhinja: x, slika: { w: 1536, h: 864 }, gotovo }])
    .catch(() => false)
    .then(() => a)
  render = { zapis, slika }
  return slika
}

// ---------- stanja ----------
type Stanje = 'izbor' | 'pravi' | 'gotovo' | 'cita' | 'u3d' | 'greska' | 'limit'
/** Napravljena slika, sa AI-jem ili iz našeg 3D-a; važi dok se slike ne promijene. */
let nova: string | null = null
function pokazi(s: Stanje) {
  for (const e of svi('[data-stanje]')) e.hidden = e.dataset.stanje !== s
  for (const e of svi('[data-na-sliku]')) e.hidden = !nova
  nadji(`[data-stanje=${s}] h2`).focus({ preventScroll: true })
  scrollTo({ top: 0 })
}
let redni = 0
let ai: Partial<StanjeAi> = {}
function ostalo(novo: Partial<StanjeAi>) {
  ai = { ...ai, ...novo }
  const s =
    ai.ukljuceno === false
      ? F.iskljuceno
      : ai.mjesecni
        ? F.mjesec
        : popuni(T.ostalo, { slike: ai.slike ?? 0, citanja: ai.citanja ?? 0 })
  for (const e of svi('[data-ostalo]')) e.textContent = `${s}${/[.]$/.test(s) ? '' : '.'}`
}
/** Zašto AI sada ne može, ili null kad može. Prije odgovora servera pušta, a server svakako odlučuje. */
const prepreka = (sta: 'slike' | 'citanja') =>
  ai.ukljuceno === false ? 'iskljuceno' : ai.mjesecni ? 'mjesec' : ai[sta] === 0 ? 'dosta' : null
/** Bez AI slike kupac dobija gotov tekst i sliku svoje kuhinje (FR-084), a bez čitanja četiri koraka. */
function limit(sta: 'slike' | 'citanja', zbog: 'iskljuceno' | 'mjesec' | 'dosta', kad = ai.kada) {
  // bez slike zida nema šta da se da drugom alatu, ali 3D i dalje radi dok ima čitanja
  const samo3d = sta === 'slike' && !slike.zid
  if (samo3d && prepreka('citanja')) return limit('citanja', zbog, kad)
  const N = sta === 'slike' ? F : T
  const saTekstom = sta === 'slike' && !samo3d
  nadji('[data-stanje=limit] h2').textContent = N[zbog]
  nadji('[data-limit-opis]').textContent =
    zbog === 'iskljuceno' ? N.iskljucenoOpis : popuni(samo3d ? T.slikeSutra : N.dostaOpis, { kada: kada(j, kad) })
  nadji('[data-sa-tekstom]').hidden = !saTekstom
  nadji('[data-koraci]').hidden = sta === 'slike'
  nadji('[data-stanje=limit] [data-u3d]').hidden = sta !== 'slike'
  const okvir = nadji('[data-moja-slika]')
  const preuzmi = nadji<HTMLAnchorElement>('[data-preuzmi-kuhinju]')
  // kupac svoju sliku kuhinje već ima
  okvir.hidden = !saTekstom || !!slike.kuhinja
  preuzmi.hidden = true
  pokazi('limit')
  if (!saTekstom) return
  const x = naZid(cm())
  zahtjev.value = slike.kuhinja ? F.zahtjevUzor : zahtjevZaSliku(x, j)
  if (slike.kuhinja) return
  const moj = redni
  okvir.classList.add('ceka')
  slikaKuhinje(x).then((a) => {
    if (moj !== redni) return
    okvir.classList.remove('ceka')
    okvir.hidden = !a
    preuzmi.hidden = !a
    if (!a) return
    nadji<HTMLImageElement>('img', okvir).src = a
    preuzmi.href = a
  })
}
function greska(naslov: string, razlog: string) {
  nadji('[data-stanje=greska] h2').textContent = naslov
  nadji('[data-razlog]').textContent = razlog
  pokazi('greska')
}

// ---------- izbor slika ----------
type Sta = 'zid' | 'kuhinja'
const slike: Record<Sta, Blob | null> = { zid: null, kuhinja: null }
const adrese: Record<Sta, string> = { zid: '', kuhinja: '' }
const red = redom()
const duzina = nadji<HTMLInputElement>('#duzina')
const saglasnost = nadji<HTMLInputElement>('#saglasnost')
const zahtjev = nadji<HTMLTextAreaElement>('#zahtjev')
const natpisGreske = (g: string) => nadji(`[data-greska=${g}]`)
const nacrt = nadji<SVGSVGElement>('[data-nacrt] svg')
const opisKuhinje = popuni(sacuvana ? T.mojaKuh : T.naseKuh, {
  kuhinja: r.malo(imeKuhinje(k, j)).replace(/ m$/, '\u00a0m'),
})
const uloge = {
  zid: {
    nasa: '/slike/prazno/orah.webp',
    alt: [T.nasZidAlt, T.vasZidAlt],
    sada: [T.nasZid, T.vasZid],
    dugme: [T.zidDodajte, T.zidDrugi],
  },
  kuhinja: {
    nasa: '/slike/cijela/orah.webp',
    alt: [T.nasaKuhAlt, T.vasaKuhAlt],
    sada: [opisKuhinje, T.vasaKuh],
    dugme: [T.kuhDodajte, T.kuhDrugi],
  },
} as const
const ishod = () => (slike.zid ? (slike.kuhinja ? 'oboje' : 'zid') : slike.kuhinja ? 'kuhinja' : 'nista')

function postavi(sta: Sta, slika: Blob | null) {
  const okvir = nadji(`[data-mjesto=${sta}]`)
  const u = uloge[sta]
  const i = slika ? 1 : 0
  slike[sta] = slika
  nova = null
  URL.revokeObjectURL(adrese[sta])
  adrese[sta] = slika ? URL.createObjectURL(slika) : ''
  const img = nadji<HTMLImageElement>('[data-slika]', okvir)
  img.src = adrese[sta] || u.nasa
  img.alt = u.alt[i]
  nadji('[data-sada]', okvir).textContent = u.sada[i]
  nadji('[data-fajl-tekst]', okvir).textContent = u.dugme[i]
  nadji('[data-ukloni]', okvir).hidden = !slika
  if (sta === 'zid')
    for (const e of svi<HTMLImageElement>('[data-prije-slika]')) {
      e.src = img.src
      e.alt = img.alt
    }
  else {
    // sačuvana kuhinja nema gotovu sliku, pa se pokazuje njen crtež
    const crtez = !slika && !!sacuvana
    img.hidden = crtez
    nadji('[data-nacrt]').hidden = !crtez
    nadji('[data-promijenite]').hidden = !!slika
  }
  nadji('[data-ishod]').textContent = T.ishod[ishod()]
  nadji('[data-ide]').hidden = !slike.zid && !slike.kuhinja
}
for (const sta of ['zid', 'kuhinja'] as const) {
  const polje = nadji<HTMLInputElement>(`#${sta}`)
  const g = natpisGreske(sta)
  polje.addEventListener('change', () =>
    red.pripremi(async () => {
      const f = polje.files?.[0]
      if (!f) return
      g.textContent = ''
      const { slika, sitna, w, h } = await pripremi(f)
      // isti fajl može da se izabere ponovo
      polje.value = ''
      const losa = typeof slika === 'string'
      g.className = losa ? 'greska' : 'sit'
      g.textContent = losa ? popuni(F[slika], { w, h }) : sitna ? popuni(F.sitna, { w, h }) : ''
      if (!losa) postavi(sta, slika)
    }),
  )
  nadji(`[data-mjesto=${sta}] [data-ukloni]`).addEventListener('click', () =>
    red.pripremi(async () => {
      g.textContent = ''
      postavi(sta, null)
      polje.focus()
    }),
  )
}
new ResizeObserver(() => {
  const { clientWidth: w, clientHeight: h } = nacrt
  if (w) ucrtaj(nacrt, w, h, crtajZid(k, glavni(k).mjesto, { w, h, kote: true, metar: b.metar }).svg)
}).observe(nacrt)

/** null kad je prazno, NaN kad nije mjera zida. */
function cm(): number | null {
  if (!duzina.value.trim()) return null
  const x = uCentimetre(duzina.value, true)
  return x >= ZID_SA_SLIKE[0] && x <= ZID_SA_SLIKE[1] ? x : Number.NaN
}
duzina.addEventListener('input', () => {
  natpisGreske('duzina').textContent = ''
  duzina.removeAttribute('aria-invalid')
})
saglasnost.addEventListener('change', () => {
  natpisGreske('saglasnost').textContent = ''
})
/** Može li se krenuti: mjera je ispravna, a za slanje slike postoji saglasnost. */
function spremno(salje: boolean): boolean {
  const lose = Number.isNaN(cm())
  const bez = salje && !saglasnost.checked
  natpisGreske('duzina').textContent = lose ? T.losaDuzina : ''
  if (lose) duzina.setAttribute('aria-invalid', 'true')
  natpisGreske('saglasnost').textContent = bez ? F.faliSaglasnost : ''
  if (!lose && !bez) return true
  if (nadji('[data-stanje=izbor]').hidden) pokazi('izbor')
  if (lose) duzina.focus()
  else saglasnost.focus()
  return false
}

// ---------- slika, prvi korak ----------
let poslato = false
async function posalji<O>(put: string, f: FormData, ms: number): Promise<O | { greska: string }> {
  poslato = true
  try {
    const odg = await fetch(put, { method: 'POST', body: f, signal: AbortSignal.timeout(ms) })
    return await odg.json()
  } catch {
    // stanje „greska“ kaže šta dalje
    return { greska: 'ai_nedostupan' }
  }
}
type Odgovor = { preostalo?: number; greska?: string; kada?: string }
function pokaziSliku(adresa: string, izAi: boolean) {
  nova = adresa
  nadji('[data-pp]').hidden = !izAi
  nadji('[data-nasa-slika]').hidden = izAi
  nadji<HTMLImageElement>(izAi ? '[data-poslije-slika]' : '[data-nasa-slika] img').src = adresa
  const preuzmi = nadji<HTMLAnchorElement>('[data-preuzmi]')
  preuzmi.href = adresa
  preuzmi.download = izAi ? 'kuhinja-ai.webp' : 'kuhinja.jpg'
  nadji('[data-ai]').hidden = !izAi
  nadji('[data-netacno]').textContent = !izAi ? T.izNaseg : slike.kuhinja ? F.uzorNetacno : F.netacno
  nadji('[data-stanje=gotovo] h2').textContent = slike.zid ? F.gotovo : T.uNasem
  pokazi('gotovo')
}
/** Naša kuhinja u našem prostoru već postoji u 3D-u, pa slika ne traži AI. */
async function izNaseg3d() {
  if (!spremno(false)) return
  const moj = ++redni
  pokazi('pravi')
  const a = await slikaKuhinje(naZid(cm()))
  if (moj !== redni) return
  if (a) return pokaziSliku(a, false)
  // uređaj bez 3D-a: ostaju mjere, cijena i konfigurator
  return u3d()
}
async function napravi() {
  if (!slike.zid && !slike.kuhinja) return izNaseg3d()
  const ne = prepreka('slike')
  if (!spremno(!ne)) return
  const moj = ++redni
  if (ne) return limit('slike', ne)
  pokazi('pravi')
  const x = naZid(cm())
  const f = new FormData()
  const soba = slike.zid ?? (await pripremiRender(uloge.zid.nasa).catch(() => null))
  if (moj !== redni) return
  if (!soba) return greska(F.nije, F.nedostupno)
  f.set('fotografija', soba, 'soba.jpg')
  f.set('saglasnost', 'da')
  f.set('zapis', zapisi(x))
  f.set('jezik', j)
  if (slike.kuhinja) f.set('uzor', slike.kuhinja, 'uzor.jpg')
  else {
    const a = await slikaKuhinje(x)
    const s = a && (await pripremiRender(a).catch(() => null))
    if (s) f.set('kuhinja', s, 'kuhinja.jpg')
  }
  // odustao prije slanja: ništa nije ni otišlo
  if (moj !== redni) return
  const o: Odgovor & { slika?: string } = await posalji('/api/slika', f, 130_000)
  if (o.preostalo !== undefined) ostalo({ slike: o.preostalo })
  if (moj !== redni) return
  poslato = false
  if (o.slika) return pokaziSliku(`data:image/webp;base64,${o.slika}`, true)
  if (o.greska === 'dnevni_limit') return limit('slike', 'dosta', o.kada)
  if (o.greska === 'mjesecni_limit') return limit('slike', 'mjesec', o.kada)
  const razlozi: Record<string, string> = {
    nije_soba: F.nijeProstor,
    nije_kuhinja: F.uzorNije,
    losa_slika: F.format,
    odbijeno: F.odbijeno,
  }
  greska(F.nije, razlozi[o.greska ?? ''] ?? F.nedostupno)
}
const prije = nadji<HTMLInputElement>('[data-prije]')
const podijeli = () => nadji('[data-pp]').style.setProperty('--p', String(Number(prije.value) / 100))
prije.addEventListener('input', podijeli)
podijeli()

// ---------- 3D, posljednji korak ----------
type Procitano = Odgovor & {
  zapis?: string
  iznova?: boolean
  bezDijela?: boolean
  cijela?: boolean
  odsjeceno?: boolean
  priblizno?: Polje[]
}
/** Kuhinja iz konfiguratora je već poznata, pa se čita samo ona sa kupčeve slike: sa njegovog zida ako je tamo. */
async function u3d() {
  const ne = slike.kuhinja ? prepreka('citanja') : null
  if (!spremno(!!slike.kuhinja && !ne)) return
  const moj = ++redni
  const L = cm()
  // naša slika i 3D su ista slika, pa se ne pokazuje dvaput
  const lijeva = slike.zid || slike.kuhinja ? (nova ?? (adrese.kuhinja || adrese.zid)) : ''
  for (const e of svi<HTMLImageElement>('[data-citana]')) if (lijeva) e.src = lijeva
  if (!slike.kuhinja) {
    const x = naZid(L)
    const ima = b.metar(glavni(x).duzina)
    const kratko =
      L !== null && glavni(x).duzina !== L
        ? popuni(T.neStaje, { zid: b.metar(L), ima })
        : L === null && slike.zid
          ? popuni(T.bezDuzine, { ima })
          : ''
    return pokaziU3d(x, [kratko], lijeva, false, moj)
  }
  if (ne) return limit('citanja', ne)
  pokazi('cita')
  const f = new FormData()
  let slika: Blob | string = slike.kuhinja
  if (nova) {
    const fajl = new File([await (await fetch(nova)).blob()], 'nova.webp', { type: 'image/webp' })
    slika = (await pripremi(fajl)).slika
  }
  if (moj !== redni) return
  if (typeof slika === 'string') return greska(T.nije, F.nedostupno)
  f.set('slika', slika, 'kuhinja.jpg')
  f.set('saglasnost', 'da')
  if (L !== null) f.set('duzina', String(L))
  const o: Procitano = await posalji('/api/prepoznaj', f, 60_000)
  if (o.preostalo !== undefined) ostalo({ citanja: o.preostalo })
  if (moj !== redni) return
  poslato = false
  const p = o.zapis ? procitaj(o.zapis) : null
  if (p && 'kuhinja' in p) {
    const napomene = [
      o.priblizno?.length ? popuni(T.priblizno, { sta: o.priblizno.map((x) => r.malo(t.polja[x])).join(', ') }) : '',
      o.iznova ? T.iznova : '',
      o.bezDijela ? T.bezDijela : '',
      o.odsjeceno ? T.odsjeceno : '',
      o.cijela === false && !o.odsjeceno ? T.nijeCijela : '',
    ]
    return pokaziU3d(p.kuhinja, napomene, lijeva, L === null, moj)
  }
  if (o.greska === 'dnevni_limit') return limit('citanja', 'dosta', o.kada)
  if (o.greska === 'mjesecni_limit') return limit('citanja', 'mjesec', o.kada)
  const razlozi: Record<string, string> = {
    nije_kuhinja: T.nijeKuhinja,
    losa_slika: F.format,
    odbijeno: F.odbijeno,
  }
  greska(T.nije, razlozi[o.greska ?? ''] ?? F.nedostupno)
}

function pokaziU3d(x: Kuhinja, napomene: string[], lijeva: string, procjena: boolean, moj: number) {
  // kod ugaone kuhinje oba zida, svaki do ugla; inače prazan zid pored kuhinje ne ulazi u dužinu
  const ugaona = x.oblik === 'L' || x.oblik === 'U'
  const zid = x.nizovi
    .filter((n) => n.mjesto !== 'ostrvo')
    .map((n) => b.metar(n.duzina + (ugaona ? n.pocetak : 0)))
    .join(' + ')
  const boje = [...new Set([imeIzbora(j, 'boja', x.izbor.boja), imeIzbora(j, 'boja', x.izbor.bojaGore)])]
  const redovi: [string, string][] = [
    [t.kuh.oblik, t.oblici[x.oblik]],
    [t.jed.zid, procjena ? popuni(T.procjena, { zid }) : zid],
    [t.polja.boja, boje.join(', ')],
    [t.polja.front, imeIzbora(j, 'front', x.izbor.front)],
    [t.polja.ploca, imeIzbora(j, 'ploca', x.izbor.ploca)],
    [t.jed.okvirno, b.raspon(cijena(x))],
  ]
  nadji('[data-procitano]').replaceChildren(
    ...redovi.map(([ime, v]) => el('div', {}, el('dt', {}, ime), el('dd', {}, v))),
  )
  const sve = [...napomene, slike.zid ? T.soba : ''].filter(Boolean)
  nadji('[data-napomene]').replaceChildren(...sve.map((s) => el('li', {}, s)))
  nadji('[data-slicna]').hidden = !slike.kuhinja
  nadji('[data-lijeva]').hidden = !lijeva
  const opis = nova ? T.aiSlika : T.vasa
  nadji('[data-citana-opis]').textContent = opis
  nadji<HTMLImageElement>('[data-lijeva] img').alt = opis
  nadji<HTMLAnchorElement>('[data-otvori]').href = adresa(j, 'napravite', x)
  const okvir = nadji('[data-nasa]')
  const slika = nadji<HTMLImageElement>('img', okvir)
  okvir.hidden = false
  okvir.classList.add('ceka')
  slika.removeAttribute('src')
  pokazi('u3d')
  slikaKuhinje(x).then((a) => {
    if (moj !== redni) return
    okvir.classList.remove('ceka')
    // bez 3D-a na uređaju ostaju podaci i dugmad
    okvir.hidden = !a
    if (a) slika.src = a
  })
}

// ---------- dugmad ----------
nadji('[data-dalje]').addEventListener('click', () => red.poslije(napravi))
for (const d of svi('[data-u3d]')) d.addEventListener('click', () => red.poslije(u3d))
for (const d of svi('[data-izbor]'))
  d.addEventListener('click', () => {
    redni++
    pokazi('izbor')
  })
for (const d of svi('[data-na-sliku]'))
  d.addEventListener('click', () => {
    redni++
    pokazi('gotovo')
  })
for (const d of svi('[data-odustani]'))
  d.addEventListener('click', async () => {
    redni++
    pokazi(nova ? 'gotovo' : 'izbor')
    if (!poslato) return
    poslato = false
    // server je već odbio od dnevnog broja
    ostalo(await stanjeAi())
  })
nadji('[data-kopiraj]').addEventListener('click', () =>
  kopiraj(
    zahtjev.value,
    () => javi(F.kopirano),
    () => {
      zahtjev.focus()
      zahtjev.select()
      javi(F.oznaceno)
    },
  ),
)

postavi('zid', null)
postavi('kuhinja', null)
stanjeAi().then(ostalo)
addEventListener('hashchange', () => location.reload())
