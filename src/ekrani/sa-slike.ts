// Kuhinja sa slike: izbor, čitanje, poređenje slike i 3D-a, pa konfigurator (US11).
import { snimi } from '../3d/snimi.ts'
import { cijena, type Polje } from '../kuhinja/cijena.ts'
import { procitaj } from '../kuhinja/link.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { ZID_SA_SLIKE } from '../kuhinja/sa-slike.ts'
import { imeIzbora } from '../nacrt/sadrzaj.ts'
import { pripremi, redom } from '../ponasanje/fotografija.ts'
import { uCentimetre } from '../ponasanje/mjera.ts'
import { brojevi, uzBroj } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni, recenice } from '../tekst/recenice.ts'
import { kada, stanjeAi } from './ai.ts'
import { el, nadji, svi } from './dom.ts'
import { adresa } from './ulaz.ts'
import { uzmiUzor } from './uzor.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const t = tekst(j)
const [T, F] = [t.slk, t.foto]
const b = brojevi(j)

type Stanje = 'izbor' | 'cita' | 'gotovo' | 'greska' | 'limit'
function pokazi(s: Stanje, fokus = true) {
  for (const e of svi('[data-stanje]')) e.hidden = e.dataset.stanje !== s
  if (!fokus) return
  nadji(`[data-stanje=${s}] h2`).focus({ preventScroll: true })
  scrollTo({ top: 0 })
}
let ostaloCitanja = 0
let sutra: string | undefined
function ostalo(n: number) {
  ostaloCitanja = n
  for (const e of svi('[data-ostalo]')) e.textContent = popuni(T.danas, { n, rijec: uzBroj(j, n, T.rijec) })
}
function limit(naslov: string, opis: string, fokus = true) {
  nadji('[data-stanje=limit] h2').textContent = naslov
  nadji('[data-limit-opis]').textContent = opis
  pokazi('limit', fokus)
}
const nemaVise = (naslov: string, kad: string | undefined, fokus = true) =>
  limit(naslov, popuni(T.dostaOpis, { kada: kada(j, kad) }), fokus)

// ---------- izbor ----------
const polje = nadji<HTMLInputElement>('#slika')
const duzina = nadji<HTMLInputElement>('#duzina')
const saglasnost = nadji<HTMLInputElement>('#saglasnost')
const greska = (g: string) => nadji(`[data-greska=${g}]`)
const red = redom()
let slika: Blob | null = null
let adresaSlike = ''
async function primi(f: File) {
  const g = greska('slika')
  const { slika: r, sitna, w, h } = await pripremi(f)
  if (typeof r === 'string') {
    g.className = 'greska'
    g.textContent = popuni(F[r], { w, h })
    return
  }
  g.className = sitna ? 'sit' : 'greska'
  g.textContent = sitna ? popuni(T.sitna, { w, h }) : ''
  slika = r
  URL.revokeObjectURL(adresaSlike)
  adresaSlike = URL.createObjectURL(r)
  const primjer = nadji<HTMLImageElement>('[data-primjer-slika]')
  for (const i of [primjer, ...svi<HTMLImageElement>('[data-moja]')]) i.src = adresaSlike
  primjer.alt = T.vasa
  nadji('[data-primjer-opis]').hidden = true
  nadji('[data-fajl-tekst]').textContent = T.druga
}
polje.addEventListener('change', () =>
  red.pripremi(async () => {
    const f = polje.files?.[0]
    if (!f) return
    greska('slika').textContent = ''
    await primi(f)
    // isti fajl može da se izabere ponovo
    polje.value = ''
  }),
)
saglasnost.addEventListener('change', () => {
  greska('saglasnost').textContent = ''
})
/** null kad je prazno, NaN kad nije mjera zida. */
function cm(): number | null {
  if (!duzina.value.trim()) return null
  const x = uCentimetre(duzina.value, true)
  return x >= ZID_SA_SLIKE[0] && x <= ZID_SA_SLIKE[1] ? x : Number.NaN
}
duzina.addEventListener('input', () => {
  greska('duzina').textContent = ''
  duzina.removeAttribute('aria-invalid')
})

// ---------- čitanje ----------
type Odgovor = {
  zapis?: string
  iznova?: boolean
  bezDijela?: boolean
  cijela?: boolean
  odsjeceno?: boolean
  priblizno?: Polje[]
  preostalo?: number
  greska?: string
  kada?: string
}
let redni = 0
async function slozi() {
  const L = cm()
  if (!slika && !greska('slika').textContent) {
    greska('slika').className = 'greska'
    greska('slika').textContent = T.fali
  }
  if (Number.isNaN(L)) {
    greska('duzina').textContent = T.losaDuzina
    duzina.setAttribute('aria-invalid', 'true')
  }
  greska('saglasnost').textContent = saglasnost.checked ? '' : F.faliSaglasnost
  if (!slika) return polje.focus()
  if (Number.isNaN(L)) return duzina.focus()
  if (!saglasnost.checked) return saglasnost.focus()
  const moj = ++redni
  pokazi('cita')
  const f = new FormData()
  f.set('slika', slika, 'kuhinja.jpg')
  f.set('saglasnost', 'da')
  if (L !== null) f.set('duzina', String(L))
  let o: Odgovor = { greska: 'ai_nedostupan' }
  try {
    const r = await fetch('/api/prepoznaj', { method: 'POST', body: f, signal: AbortSignal.timeout(60_000) })
    o = await r.json()
  } catch {
    // stanje „greska“ kaže šta dalje
  }
  if (o.preostalo !== undefined) ostalo(o.preostalo)
  if (moj !== redni) return
  const p = o.zapis ? procitaj(o.zapis) : null
  if (p && 'kuhinja' in p) return gotovo(p.kuhinja, o, L === null, moj)
  if (o.greska === 'dnevni_limit') return nemaVise(T.dosta, o.kada)
  if (o.greska === 'mjesecni_limit') return nemaVise(T.mjesec, o.kada)
  const razlog = { nije_kuhinja: T.nijeKuhinja, losa_slika: F.format, odbijeno: F.odbijeno }[o.greska ?? '']
  nadji('[data-razlog]').textContent = razlog ?? F.nedostupno
  pokazi('greska')
}
nadji('[data-slozi]').addEventListener('click', () => red.poslije(slozi))
nadji('[data-odustani]').addEventListener('click', async () => {
  redni++
  pokazi('izbor')
  ostalo((await stanjeAi()).citanja)
})
for (const d of svi('[data-ponovo]'))
  d.addEventListener('click', () => {
    redni++
    if (ostaloCitanja) pokazi('izbor')
    else nemaVise(T.dosta, sutra)
  })

// ---------- rezultat ----------
function gotovo(k: Kuhinja, o: Odgovor, procjena: boolean, moj: number) {
  // kod ugaone kuhinje oba zida, svaki do ugla
  const zid = k.nizovi
    .filter((n) => n.mjesto !== 'ostrvo')
    .map((n) => b.metar(n.pocetak + n.duzina))
    .join(' + ')
  const c = cijena(k)
  const boje = [...new Set([imeIzbora(j, 'boja', k.izbor.boja), imeIzbora(j, 'boja', k.izbor.bojaGore)])]
  const redovi: [string, string][] = [
    [t.kuh.oblik, t.oblici[k.oblik]],
    [t.jed.zid, procjena ? popuni(T.procjena, { zid }) : zid],
    [t.polja.boja, boje.join(', ')],
    [t.polja.front, imeIzbora(j, 'front', k.izbor.front)],
    [t.polja.ploca, imeIzbora(j, 'ploca', k.izbor.ploca)],
    [t.jed.okvirno, b.raspon(c)],
  ]
  nadji('[data-procitano]').replaceChildren(
    ...redovi.map(([ime, v]) => el('div', {}, el('dt', {}, ime), el('dd', {}, v))),
  )
  const r = recenice(j)
  const napomene = [
    o.priblizno?.length ? popuni(T.priblizno, { sta: o.priblizno.map((f) => r.malo(t.polja[f])).join(', ') }) : '',
    o.iznova ? T.iznova : '',
    o.bezDijela ? T.bezDijela : '',
    o.odsjeceno ? T.odsjeceno : '',
    o.cijela === false && !o.odsjeceno ? T.nijeCijela : '',
  ].filter(Boolean)
  nadji('[data-napomene]').replaceChildren(...napomene.map((x) => el('li', {}, x)))
  for (const a of svi<HTMLAnchorElement>('[data-na]')) a.href = adresa(j, a.dataset.na ?? '', k)
  const okvir = nadji('[data-nasa]')
  okvir.hidden = false
  okvir.classList.add('ceka')
  nadji('img', okvir).removeAttribute('src')
  pokazi('gotovo')
  let ima = false
  snimi(
    nadji('[data-scena]'),
    [
      {
        kuhinja: k,
        slika: { w: 1536, h: 864 },
        gotovo(x) {
          if (moj !== redni) return
          ima = true
          nadji<HTMLImageElement>('img', okvir).src = x
        },
      },
    ],
    () => moj === redni,
  )
    .catch(() => false)
    .then(() => {
      if (moj !== redni) return
      okvir.classList.remove('ceka')
      // bez 3D-a na uređaju ostaju podaci i dugmad
      okvir.hidden = !ima
    })
}

red.pripremi(async () => {
  const f = await uzmiUzor()
  if (f) await primi(f)
})
stanjeAi().then((s) => {
  sutra = s.kada
  if (!s.ukljuceno) return limit(T.iskljuceno, T.iskljucenoOpis, false)
  if (s.mjesecni) return nemaVise(T.mjesec, s.kada, false)
  ostalo(s.citanja)
  if (!s.citanja) nemaVise(T.dosta, s.kada, false)
})
