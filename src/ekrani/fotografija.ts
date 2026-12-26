// Nova kuhinja na fotografiji prostora: izbor, čekanje, prije i poslije, greška i limit (US8).
import { snimi } from '../3d/snimi.ts'
import { Istorija } from '../kuhinja/istorija.ts'
import { zapisi } from '../kuhinja/link.ts'
import { imeKuhinje } from '../nacrt/sadrzaj.ts'
import { zahtjevZaSliku } from '../nacrt/zahtjev.ts'
import { pripremi, pripremiRender, redom } from '../ponasanje/fotografija.ts'
import { javi } from '../ponasanje/javi.ts'
import { ostava } from '../ponasanje/ostava.ts'
import { uzBroj } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni, recenice } from '../tekst/recenice.ts'
import { kada, stanjeAi } from './ai.ts'
import { nadji, svi } from './dom.ts'
import { adresa, izLinka, kopiraj, ogledna } from './ulaz.ts'
import { ostaviUzor } from './uzor.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const T = tekst(j).foto

// ---------- koja kuhinja ----------
/** Slika kuhinje koja se kupcu sviđa; kad je ima, ide ona umjesto kuhinje iz konfiguratora (FR-086). */
let uzor: Blob | null = null
const link = izLinka(j)
const sacuvana = link?.k ?? Istorija.sacuvana(ostava())
const k = sacuvana ?? ogledna
if (link?.poruka) javi(link.poruka)
nadji('[data-koja]').textContent = popuni(sacuvana ? T.koja : T.ogledna, {
  kuhinja: recenice(j).malo(imeKuhinje(k, j)).replace(/ m$/, '\u00a0m'),
})
for (const a of svi<HTMLAnchorElement>('[data-na]')) a.href = adresa(j, a.dataset.na ?? '', k)
const zahtjev = nadji<HTMLTextAreaElement>('#zahtjev')
zahtjev.value = zahtjevZaSliku(k, j)

/** Slika kuhinje iz 3D-a, pravi se jednom i tek kad zatreba. */
let render: Promise<string | null> | null = null
const slikaKuhinje = () => {
  render ??= new Promise((ok) => {
    let a: string | null = null
    snimi(nadji('[data-scena]'), [
      {
        kuhinja: k,
        slika: { w: 1536, h: 864 },
        gotovo(x) {
          a = x
        },
      },
    ])
      .catch(() => false)
      .then(() => ok(a))
  })
  return render
}

// ---------- stanja ----------
type Stanje = 'izbor' | 'pravi' | 'gotovo' | 'greska' | 'limit'
function pokazi(s: Stanje, fokus = true) {
  for (const e of svi('[data-stanje]')) e.hidden = e.dataset.stanje !== s
  if (!fokus) return
  nadji(`[data-stanje=${s}] h2`).focus({ preventScroll: true })
  scrollTo({ top: 0 })
}
let ostaloSlika = 0
function ostalo(n: number) {
  ostaloSlika = n
  const s = n ? popuni(T.danas, { n, rijec: uzBroj(j, n, T.rijec) }) : T.nijeViseDanas
  for (const e of svi('[data-ostalo]')) e.textContent = s
}
/** Bez AI slike kupac dobija gotov tekst i sliku svoje kuhinje (FR-084). */
function bezAi(naslov: string, opis: string, fokus = true) {
  nadji('[data-stanje=limit] h2').textContent = naslov
  nadji('[data-limit-opis]').textContent = opis
  zahtjev.value = uzor ? T.zahtjevUzor : zahtjevZaSliku(k, j)
  pokazi('limit', fokus)
  // kupac svoju sliku kuhinje već ima
  nadji('[data-moja-slika]').hidden = !!uzor
  nadji('[data-preuzmi-kuhinju]').hidden = true
  if (uzor) return
  slikaKuhinje().then((a) => {
    const okvir = nadji('[data-moja-slika]')
    okvir.classList.remove('ceka')
    okvir.hidden = !a
    const preuzmi = nadji<HTMLAnchorElement>('[data-preuzmi-kuhinju]')
    preuzmi.hidden = !a
    if (!a) return
    nadji<HTMLImageElement>('img', okvir).src = a
    preuzmi.href = a
  })
}
const nemaVise = (kad: string | undefined, fokus = true) =>
  bezAi(T.dosta, popuni(T.dostaOpis, { kada: kada(j, kad) }), fokus)
const mjesecPun = (kad: string | undefined, fokus = true) =>
  bezAi(T.mjesec, popuni(T.dostaOpis, { kada: kada(j, kad) }), fokus)
let sutra: string | undefined

// ---------- izbor fotografije ----------
const polje = nadji<HTMLInputElement>('#foto')
const saglasnost = nadji<HTMLInputElement>('#saglasnost')
const greskaFoto = nadji('[data-greska=foto]')
const greskaSag = nadji('[data-greska=saglasnost]')
const greskaUzor = nadji('[data-greska=uzor]')
const primjer = nadji<HTMLImageElement>('[data-primjer-slika]')
const red = redom()
let fotografija: Blob | null = null
let adresaFoto = ''
polje.addEventListener('change', () =>
  red.pripremi(async () => {
    const f = polje.files?.[0]
    if (!f) return
    greskaFoto.textContent = ''
    const { slika: r, sitna, w, h } = await pripremi(f)
    // isti fajl može da se izabere ponovo
    polje.value = ''
    if (typeof r === 'string') {
      greskaFoto.className = 'greska'
      greskaFoto.textContent = popuni(T[r], { w, h })
      return
    }
    greskaFoto.className = sitna ? 'sit' : 'greska'
    greskaFoto.textContent = sitna ? popuni(T.sitna, { w, h }) : ''
    fotografija = r
    URL.revokeObjectURL(adresaFoto)
    adresaFoto = URL.createObjectURL(r)
    for (const i of [primjer, ...svi<HTMLImageElement>('[data-prije-slika]')]) i.src = adresaFoto
    primjer.alt = T.vasa
    nadji('[data-primjer-opis]').hidden = true
    nadji('[data-fajl-tekst]').textContent = T.drugaFoto
  }),
)
// ---------- slika kuhinje, nije obavezna ----------
const poljeUzor = nadji<HTMLInputElement>('#uzor')
const slikaUzora = nadji<HTMLImageElement>('[data-uzor-slika]')
function postaviUzor(b: Blob | null) {
  uzor = b
  URL.revokeObjectURL(slikaUzora.src)
  if (b) slikaUzora.src = URL.createObjectURL(b)
  else slikaUzora.removeAttribute('src')
  slikaUzora.hidden = !b
  nadji('[data-uzor-opis]').textContent = b ? T.uzorIde : T.uzorOpis
  nadji('[data-uzor-tekst]').textContent = b ? T.uzorDrugi : T.uzorDodajte
  nadji('[data-uzor-ukloni]').hidden = !b
  nadji('[data-koja-red]').hidden = !!b
}
poljeUzor.addEventListener('change', () =>
  red.pripremi(async () => {
    const f = poljeUzor.files?.[0]
    if (!f) return
    const { slika: r, w, h } = await pripremi(f)
    poljeUzor.value = ''
    greskaUzor.textContent = typeof r === 'string' ? popuni(T[r], { w, h }) : ''
    if (typeof r !== 'string') postaviUzor(r)
  }),
)
nadji('[data-uzor-ukloni]').addEventListener('click', () => {
  postaviUzor(null)
  greskaUzor.textContent = ''
  poljeUzor.focus()
})
const u3d = nadji<HTMLAnchorElement>('[data-u3d]')
u3d.addEventListener('click', async (e) => {
  if (!uzor || e.ctrlKey || e.metaKey || e.shiftKey) return
  e.preventDefault()
  await ostaviUzor(uzor)
  location.href = u3d.href
})

saglasnost.addEventListener('change', () => {
  greskaSag.textContent = ''
})

// ---------- pravljenje ----------
type Odgovor = { slika?: string; preostalo?: number; greska?: string; kada?: string }
let redni = 0
async function napravi() {
  if (!fotografija && !greskaFoto.textContent) {
    greskaFoto.className = 'greska'
    greskaFoto.textContent = T.fali
  }
  greskaSag.textContent = saglasnost.checked ? '' : T.faliSaglasnost
  if (!fotografija) return polje.focus()
  if (!saglasnost.checked) return saglasnost.focus()
  const moj = ++redni
  pokazi('pravi')
  const f = new FormData()
  f.set('fotografija', fotografija, 'soba.jpg')
  f.set('saglasnost', 'da')
  f.set('zapis', zapisi(k))
  f.set('jezik', j)
  if (uzor) f.set('uzor', uzor, 'uzor.jpg')
  else {
    const a = await slikaKuhinje()
    const r = a && (await pripremiRender(a).catch(() => null))
    if (r) f.set('kuhinja', r, 'kuhinja.jpg')
  }
  // odustao prije slanja: ništa nije ni otišlo
  if (moj !== redni) return
  poslato = true
  let o: Odgovor = { greska: 'ai_nedostupan' }
  try {
    const odg = await fetch('/api/slika', { method: 'POST', body: f, signal: AbortSignal.timeout(130_000) })
    o = await odg.json()
  } catch {
    // stanje „greska“ kaže šta dalje
  }
  if (o.preostalo !== undefined) ostalo(o.preostalo)
  if (moj !== redni) return
  poslato = false
  if (o.slika) return gotovo(`data:image/webp;base64,${o.slika}`)
  if (o.greska === 'dnevni_limit') return nemaVise(o.kada)
  if (o.greska === 'mjesecni_limit') return mjesecPun(o.kada)
  const razlog = { nije_soba: T.nijeProstor, nije_kuhinja: T.uzorNije, losa_slika: T.format, odbijeno: T.odbijeno }[
    o.greska ?? ''
  ]
  nadji('[data-razlog]').textContent = razlog ?? T.nedostupno
  pokazi('greska')
}
let poslato = false
nadji('[data-napravi]').addEventListener('click', () => red.poslije(napravi))
nadji('[data-odustani]').addEventListener('click', async () => {
  redni++
  pokazi('izbor')
  if (!poslato) return
  poslato = false
  // server je već odbio sliku od dnevnog broja
  ostalo((await stanjeAi()).slike)
})

function gotovo(a: string) {
  nadji<HTMLImageElement>('[data-poslije-slika]').src = a
  nadji<HTMLAnchorElement>('[data-preuzmi]').href = a
  nadji('[data-otvori]').hidden = !!uzor
  u3d.hidden = !uzor
  nadji('[data-netacno]').textContent = uzor ? T.uzorNetacno : T.netacno
  pokazi('gotovo')
}
const prije = nadji<HTMLInputElement>('[data-prije]')
const podijeli = () => nadji('[data-pp]').style.setProperty('--p', String(Number(prije.value) / 100))
prije.addEventListener('input', podijeli)
podijeli()
for (const d of svi('[data-ponovo]'))
  d.addEventListener('click', () => (ostaloSlika ? pokazi('izbor') : nemaVise(sutra)))

nadji('[data-kopiraj]').addEventListener('click', () =>
  kopiraj(
    zahtjev.value,
    () => javi(T.kopirano),
    () => {
      zahtjev.focus()
      zahtjev.select()
      javi(T.oznaceno)
    },
  ),
)

stanjeAi().then((s) => {
  if (!s.mjesecni) sutra = s.kada
  if (!s.ukljuceno) return bezAi(T.iskljuceno, T.iskljucenoOpis, false)
  if (s.mjesecni) return mjesecPun(s.kada, false)
  ostalo(s.slike)
  if (!s.slike) nemaVise(s.kada, false)
})
addEventListener('hashchange', () => location.reload())
