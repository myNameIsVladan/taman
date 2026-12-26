// Konfigurator: jedna kuhinja u istoriji, a sve na ekranu se računa iz nje.
import { DUB, LIN, OSTRVO_IZA, okviri, PLOCA_V, vrhKuhinje } from '../3d/prostor.ts'
import type { Dodir, Projekcija, Scena } from '../3d/scena.ts'
import { oprema } from '../firma/uredjaji.ts'
import { type Mjera, staJos, ustede } from '../kuhinja/budzet.ts'
import { cijena, na50, type Polje, razlike } from '../kuhinja/cijena.ts'
import { ispravi } from '../kuhinja/ispravke.ts'
import { Istorija } from '../kuhinja/istorija.ts'
import { uLadicama } from '../kuhinja/ladice.ts'
import { zapisi } from '../kuhinja/link.ts'
import {
  DOZVOLJENE,
  DOZVOLJENE_GORE,
  type Element as Element_,
  type Izbor,
  jeProlazan,
  jeVisok,
  KLASE,
  type Kuhinja,
  type Mjesto,
  polozaji,
  type VrstaDonjeg,
  type VrstaGornjeg,
} from '../kuhinja/model.ts'
import { type Gdje, provjeri, type Upozorenje } from '../kuhinja/pravila.ts'
import {
  dodaci,
  dodaj,
  elementNa,
  granice,
  mozeUkloniti,
  nizNa,
  type Potez,
  premjesti,
  promijeniDuzinu,
  promijeniSirinu,
  promijenjeni,
  rucniGornji,
  saOstrvom,
  sirine,
  sljedece,
  ukloni,
  zamijeni,
  zamjene,
} from '../kuhinja/uredi.ts'
import { imeIzbora, sadrzaj } from '../nacrt/sadrzaj.ts'
import { slicica } from '../nacrt/slicica.ts'
import { crtajTlocrt } from '../nacrt/tlocrt.ts'
import { type CrtezZida, crtajZid } from '../nacrt/zid.ts'
import { NAJMANJI, procitajBudzet, upisiBudzet } from '../ponasanje/budzet.ts'
import { javi } from '../ponasanje/javi.ts'
import { uCentimetre, uEvre } from '../ponasanje/mjera.ts'
import { ostava, smanjeno } from '../ponasanje/ostava.ts'
import { korakTipke, PRAG, povuci } from '../ponasanje/povuci.ts'
import { oznaci, radioTipke } from '../ponasanje/radio.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, put, tekst } from '../tekst/index.ts'
import { popuni, recenice, slijeva } from '../tekst/recenice.ts'
import { el, nadji, svi, tabela, ucrtaj, ugaseno, ugasi } from './dom.ts'
import { savjetnik } from './savjetnik.ts'
import { izLinka, kopiraj, ogledna, polazna } from './ulaz.ts'
import { vodic } from './vodic.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const t = tekst(j)
const T = t.konf
const b = brojevi(j)
const r = recenice(j)
const tijelo = document.body

// ---------- početna kuhinja: iz linka, od polazne, zapamćena, pa orah ----------
const spremiste = ostava()
const link = izLinka(j)
const upit = new URLSearchParams(location.search)
const odabrana = polazna(upit.get('od'))
const sacuvana = link || odabrana ? null : Istorija.sacuvana(spremiste)
const I = new Istorija(link?.k ?? odabrana ?? sacuvana ?? ogledna, spremiste)
const pocetnaPoruka = link?.poruka || (sacuvana ? T.nastavak : '')

let S: Scena | null = null
const V = vodic([T.v1, T.v2, T.v3], { korak: T.vodicKorak, dalje: T.dalje, gotovo: T.gotovo })
let zid: Mjesto = I.sada.nizovi[0]?.mjesto ?? 0
let iz: Gdje | null = null
let greske: Upozorenje[] = []
let ispravka: ReturnType<typeof ispravi> = null
let bezUpozorenja = false
let pogled: 'cijela' | 'izbliza' | 'ladica' = 'cijela'
let vuce = false
const k = () => I.sada
const brNiza = (m: Mjesto) => k().nizovi.findIndex((n) => n.mjesto === m)

// ---------- promjena ----------
type Kako = { spoj?: string; kadar?: boolean }
function postavi(nova: Kuhinja, o: Kako = {}) {
  I.promijeni(nova, o.spoj ?? null)
  osvjezi(o.kadar)
}
function primijeni(p: Potez, o: Kako = {}) {
  // viseći koje je kupac uredio ne nestaju bez riječi
  const prije = k()
  gornjiIznova =
    prije.nizovi.some((n) => rucniGornji(prije, n.mjesto) && !rucniGornji(p.kuhinja, n.mjesto)) && !p.gdje.gore
  iz = p.gdje
  postavi(p.kuhinja, o)
}
let gornjiIznova = false
/** Šta je urađeno, i ako su zbog toga viseći složeni iznova. */
const reci = (...sta: string[]) => javi([...sta, gornjiIznova ? T.gornjiIznova : ''].filter(Boolean).join(' '))
let satLinka = 0
function osvjezi(kadar = false) {
  if (!nizNa(k(), zid)) zid = k().nizovi[0]?.mjesto ?? 0
  if (iz && !elementNa(k(), iz)) iz = null
  if (iz) zid = iz.mjesto
  greske = provjeri(k())
  bezUpozorenja = false
  panel()
  upozori()
  traka()
  crtezi()
  ugasi(nadji('[data-vrati]'), !I.imaVrati)
  ugasi(nadji('[data-ponovi]'), !I.imaPonovi)
  clearTimeout(satLinka)
  satLinka = window.setTimeout(uAdresu, vuce ? 400 : 60)
  uSliku(kadar)
}
const uAdresu = () => {
  const h = `#k=${zapisi(k())}`
  if (location.hash !== h) history.replaceState(null, '', location.pathname + h)
  for (const a of svi<HTMLAnchorElement>('[data-koraci-veza]')) a.href = put(j, 'koraci') + h
  for (const a of svi<HTMLAnchorElement>('[data-moja-veza]')) a.href = put(j, 'moja-kuhinja') + h
}
/** Kuhinja bez ladice sa posuđem nema šta da pokaže u tom pogledu. */
const ladicaIma = () => {
  const ima = !S || S.imaLadicu()
  nadji('[data-pogled=ladica]').hidden = !ima
  if (!ima && pogled === 'ladica') nadji('[data-pogled=cijela]').click()
}
let ceka = 0
/** Najviše jedna gradnja po kadru; račun svjetla ide svojim putem u pozadini. */
function uSliku(kadar: boolean) {
  if (!S || ceka) {
    if (kadar) trebaKadar = true
    return
  }
  trebaKadar ||= kadar
  ceka = requestAnimationFrame(() => {
    ceka = 0
    S?.postavi(k()).then(ladicaIma).catch(prekini)
    if (trebaKadar && !vuce) {
      trebaKadar = false
      if (!hoda()) S?.idi(pogled, 0.7)
    }
    priblizi()
    S?.osvjezi()
  })
}
let trebaKadar = false

// ---------- desni panel ----------
const saIzborom = (f: Polje, v: string): Kuhinja => {
  const i = k().izbor
  const obje = f === 'boja' && i.boja === i.bojaGore
  return { ...k(), izbor: { ...i, [f]: v, ...(obje ? { bojaGore: v } : {}) } }
}
const razlikaTekst = (x: number) => (x ? b.razlika(x) : T.isto)

function panel() {
  const kuh = k()
  const c = cijena(kuh)
  for (const g of svi('[data-polje]')) {
    const f = g.dataset.polje as Polje
    oznaci(g, (x) => x.dataset.v === kuh.izbor[f])
    for (const x of svi('[role=radio]', g)) {
      const e = x.querySelector('[data-razlika]')
      if (!e) continue
      const v = x.dataset.v ?? ''
      e.textContent = v === kuh.izbor[f] ? T.izabrano : razlikaTekst(na50(cijena(saIzborom(f, v)).ukupno - c.ukupno))
    }
  }
  oznaci(nadji('[data-led]'), (x) => (x.dataset.v === 'da') === kuh.izbor.led)
  oznaci(nadji('[data-ambijent]'), (x) => x.dataset.v === kuh.izbor.ambijent)
  nadji('[data-grupa=ostrvo]').hidden = kuh.oblik !== 'zid' && kuh.oblik !== 'ostrvo'
  oznaci(nadji('[data-ostrvo]'), (x) => (x.dataset.v === 'da') === (kuh.oblik === 'ostrvo'))
  const klase = nadji('[data-klase]')
  oznaci(klase, (x) => x.dataset.v === kuh.uredjaji.klasa)
  for (const x of svi('[role=radio]', klase)) {
    const klasa = x.dataset.v as (typeof KLASE)[number]
    nadji('[data-klasa-cijena]', x).textContent = b.evra(
      cijena({ ...kuh, uredjaji: { ...kuh.uredjaji, klasa } }).uredjaji,
    )
  }

  // cijena
  nadji('[data-cijena]').textContent = b.raspon(c)
  promjenaCijene(c.ukupno)
  if (!vuce) budzet()
  const tekstovi = sadrzaj(kuh, j)
  nadji('[data-stavke]').replaceChildren(
    ...tekstovi.stavke.map(([ime, iznos]) => el('div', {}, el('dt', {}, ime), el('dd', {}, iznos))),
  )
  nadji<HTMLInputElement>('[data-sa-uredjajima]').checked = kuh.uredjaji.uCijeni
  nadji('[data-klasa-ime]').textContent = tekstovi.uredjaji[0]
  nadji('[data-uredjaji]').textContent = tekstovi.uredjaji[1]
  nadji('[data-razlike]').replaceChildren(
    ...razlike(kuh).map((x) => {
      const na = x.polje === 'led' ? (x.na === 'da' ? T.traka : T.bezSvjetla) : imeIzbora(j, x.polje, x.na)
      const d = el('button', { type: 'button' }, el('span', {}, `${t.polja[x.polje]}: ${r.malo(na)}`))
      d.append(el('b', {}, razlikaTekst(x.iznos)))
      d.addEventListener('click', () => postavi(x.kuhinja))
      return el('li', {}, d)
    }),
  )
  duzine()

  // zid i spisak
  const biranje = nadji<HTMLSelectElement>('#izbor-zida')
  biranje.replaceChildren(
    ...kuh.nizovi.map((x) => el('option', { value: String(x.mjesto) }, `${r.mjesto(x.mjesto)}, ${b.metar(x.duzina)}`)),
  )
  oZidu()
  nadji('[data-spisak]').replaceChildren(
    ...tekstovi.spisak.map((x) => tabela(x.naslov, [T.vrsta, T.sirina, T.komada], x.redovi)),
  )
}

let prosla: number | null = null
let satPromjene = 0
/** Kratko uz cijenu: koliko je posljednji izbor promijenio. Dok traje povlačenje, mjeri se od njegovog početka. */
function promjenaCijene(ukupno: number) {
  const d = prosla === null ? 0 : na50(ukupno - prosla)
  if (!vuce || prosla === null) prosla = ukupno
  const e = nadji('[data-promjena]')
  if (!d) {
    if (vuce) e.classList.remove('da')
    return
  }
  e.textContent = b.razlika(d)
  e.classList.add('da')
  clearTimeout(satPromjene)
  satPromjene = window.setTimeout(() => e.classList.remove('da'), 3200)
}

// ---------- budžet ----------
let mojBudzet = procitajBudzet()
const poljeBudzeta = nadji<HTMLInputElement>('[data-budzet]')
const imeMjere = (x: Mjera) => {
  if (x.polje === 'led') return `${t.polja.led}: ${r.malo(x.na === 'da' ? T.traka : T.bezSvjetla)}`
  if (x.polje === 'klasa') {
    const klasa = oprema.klase.find((q) => q.id === x.na)?.ime[j] ?? x.na
    return popuni(T.klasaRed, { klasa: r.malo(klasa) })
  }
  if (x.polje === 'ladice') return T.bezLadica
  if (x.polje === 'ostrvo') return T.bezOstrva
  if (x.polje === 'uredjaji') return T.sviUredjaji
  return `${t.polja[x.polje]}: ${r.malo(imeIzbora(j, x.polje, x.na))}`
}
function budzet() {
  const c = cijena(k())
  const [stanje_, naslov, spisak, sve] = ['stanje', 'naslov', 'spisak', 'sve'].map((x) => nadji(`[data-b-${x}]`))
  if (!stanje_ || !naslov || !spisak || !sve) return
  const m = mojBudzet
  const preko = m === null ? 0 : c.do - m
  if (document.activeElement !== poljeBudzeta) poljeBudzeta.value = m === null ? '' : b.broj(m)
  nadji('[data-b-kratko]').textContent =
    m === null ? T.stavke : preko > 0 ? popuni(T.prekoKratko, { x: b.evra(na50(preko)) }) : T.uBudzetu
  spisak.replaceChildren()
  naslov.hidden = sve.hidden = true
  if (m === null) {
    stanje_.textContent = T.budzetOpis
    return
  }
  if (preko <= 0) {
    const ostaje = na50(-preko)
    stanje_.textContent = ostaje ? popuni(T.budzetStaje, { x: b.evra(ostaje) }) : T.budzetTaman
    const jos = staJos(k(), m)
    naslov.hidden = !jos.length
    naslov.textContent = T.stajeJos
    spisak.append(
      ...jos.map((x) => {
        const d = el('button', { type: 'button' }, el('span', {}, imeMjere(x)), el('b', {}, b.razlika(x.iznos)))
        d.addEventListener('click', () => postavi(x.kuhinja))
        return el('li', {}, d)
      }),
    )
    return
  }
  const u = ustede(k(), m)
  stanje_.textContent = popuni(T.budzetPreko, { x: b.evra(c.do), y: b.evra(na50(preko)) })
  if (!u.staje) stanje_.textContent += ` ${popuni(T.budzetNikad, { x: b.evra(cijena(u.kuhinja).do) })}`
  if (!u.koraci.length) return
  naslov.hidden = sve.hidden = false
  naslov.textContent = u.staje ? T.ustedaStaje : T.ustedaNajvise
  spisak.append(
    ...u.koraci.map((x) => el('li', {}, el('div', {}, el('span', {}, imeMjere(x)), el('b', {}, b.razlika(x.iznos))))),
  )
  sve.onclick = () => {
    iz = null
    postavi(u.kuhinja, { kadar: u.koraci.some((x) => x.polje === 'ostrvo') })
    dugmeRacuna.focus()
  }
}
poljeBudzeta.addEventListener('change', () => {
  const x = uEvre(poljeBudzeta.value)
  const lose = poljeBudzeta.value.trim() !== '' && !(x >= NAJMANJI && x < 1e6)
  poljeBudzeta.toggleAttribute('aria-invalid', false)
  if (lose) {
    poljeBudzeta.setAttribute('aria-invalid', 'true')
    nadji('[data-b-stanje]').textContent = T.budzetLose
    return
  }
  mojBudzet = Number.isNaN(x) ? null : Math.round(x)
  upisiBudzet(mojBudzet)
  budzet()
  poljeBudzeta.value = mojBudzet === null ? '' : b.broj(mojBudzet)
})
nadji('[data-budzet-forma]').addEventListener('submit', (e) => {
  e.preventDefault()
  poljeBudzeta.blur()
})

/** Podaci o zidu koji se uređuje. */
function oZidu() {
  nadji<HTMLSelectElement>('#izbor-zida').value = String(zid)
  const d = nizNa(k(), zid)?.donji ?? []
  nadji('[data-elemenata]').textContent = String(d.filter((e) => e.vrsta !== 'popuna' && e.vrsta !== 'praznina').length)
  const popuna = d.reduce((s, e) => s + (e.vrsta === 'popuna' ? e.sirina : 0), 0)
  nadji('[data-popuna]').textContent = popuna ? `${popuna} cm` : T.nema
}

// ---------- dužina: upis na centimetar ----------
const duzinePolje = nadji('[data-duzine]')
function duzine() {
  const kuh = k()
  const kljuc = kuh.nizovi.map((n) => n.mjesto).join()
  if (duzinePolje.dataset.k !== kljuc) {
    duzinePolje.dataset.k = kljuc
    duzinePolje.replaceChildren(
      ...kuh.nizovi.map((n) => {
        const id = `duz-${n.mjesto}`
        const p = el('input', {
          id,
          inputmode: 'decimal',
          maxlength: '9',
          autocomplete: 'off',
          'data-duz': String(n.mjesto),
          'aria-label': popuni(T.duzinaCm, { zid: r.mjesto(n.mjesto) }),
          'aria-describedby': `${id}-g`,
        })
        const upisi = () => upisDuzine(n.mjesto, p)
        p.addEventListener('focus', () => izaberiZid(n.mjesto))
        p.addEventListener('change', upisi)
        p.addEventListener('keydown', (e) => e.key === 'Enter' && upisi())
        return el(
          'div',
          {},
          el('label', { for: id }, el('span', {}, r.mjesto(n.mjesto)), p, el('i', {}, 'cm')),
          el('p', { class: 'greska', id: `${id}-g`, role: 'status' }),
        )
      }),
    )
  }
  for (const p of svi<HTMLInputElement>('[data-duz]', duzinePolje)) {
    const n = kuh.nizovi.find((x) => String(x.mjesto) === p.dataset.duz)
    if (!n || (document.activeElement === p && p.getAttribute('aria-invalid') === 'true')) continue
    p.value = String(n.duzina)
    p.removeAttribute('aria-invalid')
    nadji(`#${p.id}-g`).textContent = ''
  }
}
function upisDuzine(m: Mjesto, p: HTMLInputElement) {
  const cm = uCentimetre(p.value, true)
  const [od, doo] = granice(k(), m)
  const greska = nadji(`#${p.id}-g`)
  const lose = (s: string) => {
    p.setAttribute('aria-invalid', 'true')
    greska.textContent = s
  }
  if (!(cm >= od && cm <= doo)) return lose(popuni(T.odDo, { od, do: doo }))
  p.removeAttribute('aria-invalid')
  if (cm === nizNa(k(), m)?.duzina) {
    greska.textContent = ''
    p.value = String(cm)
    return
  }
  if (!duzina(m, cm)) lose(T.neMoze)
}
/** Vraća false kad kuhinja sa tom dužinom ne može da postoji. */
function duzina(m: Mjesto, cm: number, o: Kako = { kadar: true }) {
  const d = promijeniDuzinu(k(), m, cm)
  if ('razlog' in d) return false
  if (d.kuhinja === k()) return true
  iz = null
  zid = m
  postavi(d.kuhinja, o)
  V.uradjeno(0)
  const izostalo = d.promjene.find((x) => x.kod === 'izostavljeno')
  if (izostalo) javi(r.promjena(izostalo))
  return true
}

// ---------- nacrt i tlocrt ----------
const nacrt = nadji<SVGSVGElement>('[data-nacrt]')
const plan = nadji<SVGSVGElement>('[data-tlocrt]')
const veliki = nadji<SVGSVGElement>('#veliki')
let zadnji: CrtezZida | null = null
const opisi = (i: number) => {
  const redom = slijeva(k(), zid)
  const e = redom.find((x) => x.i === i)
  return e ? `${r.element(e.vrsta)}, ${e.sirina} cm, ${redom.indexOf(e) + 1}/${redom.length}` : ''
}
const opisGornjeg = (i: number) => {
  const e = nizNa(k(), zid)?.gornji[i]
  return e ? `${r.element(e.vrsta)}, ${e.sirina} cm, ${T.gore}` : ''
}
const naZidu = () => greske.flatMap((u) => u.elementi.filter((e) => e.mjesto === zid && !e.gore).map((e) => e.i))
function crtezi() {
  const [w, h] = [nacrt.clientWidth, nacrt.clientHeight]
  if (w && h) {
    zadnji = crtajZid(k(), zid, {
      w,
      h,
      lijevo: true,
      izabran: iz?.mjesto === zid && !iz.gore ? iz.i : null,
      izabranGore: iz?.mjesto === zid && iz.gore ? iz.i : null,
      greske: naZidu(),
      bira: opisi,
      biraGore: opisGornjeg,
    })
    ucrtaj(nacrt, w, h, zadnji.svg)
    nacrt.setAttribute('aria-label', popuni(T.izgledZida, { zid: r.mjesto(zid) }))
  }
  if (!veliki.classList.contains('sakrij') && veliki.clientWidth) {
    const [vw, vh] = [veliki.clientWidth, veliki.clientHeight]
    const c = crtajZid(k(), zid, { w: vw, h: vh, kote: true, metar: b.metar, greske: naZidu() })
    ucrtaj(veliki, vw, vh, c.svg)
    veliki.setAttribute('aria-label', popuni(T.izgledZida, { zid: r.mjesto(zid) }))
  }
  tlocrt()
}
function tlocrt() {
  const [w, h] = [plan.clientWidth, plan.clientHeight]
  if (w && h)
    ucrtaj(plan, w, h, crtajTlocrt(k().prostor, k().otvori, k(), { w, h, oko: S?.oko() ?? null, aktivan: zid }).svg)
}
function izaberiZid(m: Mjesto) {
  if (m === zid) return
  zid = m
  if (iz && iz.mjesto !== m) iz = null
  oZidu()
  traka()
  crtezi()
  S?.osvjezi()
}
nadji('#izbor-zida').addEventListener('change', (e) => {
  const v = (e.target as HTMLSelectElement).value
  izaberiZid(v === 'ostrvo' ? v : (Number(v) as Mjesto))
})

// ---------- izabrani element ----------
const alat = nadji('#alat')
const alatIzbor = nadji('#alat-izbor')
const dugme = (n: string) => nadji(`[data-radi=${n}]`, alat)
let meni: 'zamijeni' | 'dodaj' | null = null

function izaberi(g: Gdje | null) {
  iz = g && elementNa(k(), g) ? g : null
  meni = null
  if (iz) zid = iz.mjesto
  oZidu()
  traka()
  crtezi()
  S?.osvjezi()
  priblizi()
  if (iz) V.uradjeno(1)
}
/** Na telefonu je dok se element uređuje slika viša, a pogled bliži. */
const telefon = matchMedia('(max-width: 860px), (max-width: 960px) and (max-height: 480px)')
function priblizi() {
  if (!S) return
  S.istakni(iz && !iz.gore && !hoda() ? { niz: brNiza(iz.mjesto), el: iz.i } : null)
  if (hoda()) return
  const niz = iz ? okviri(k()).findIndex((o) => o.niz.mjesto === iz?.mjesto) : -1
  if (iz && telefon.matches && niz >= 0) {
    pogled = 'cijela'
    oznaciPogled()
    S.uz({ niz, el: iz.i, gore: !!iz.gore })
  } else S.uz(null)
}
/** Koji indeks u nizu je lijevo na slici; bez slike važi pogled sprijeda. */
function lijevoJe(g: Gdje): -1 | 1 {
  const okv = okviri(k())
  const i = okv.findIndex((o) => o.niz.mjesto === g.mjesto)
  const o = okv[i]
  const spreda = g.mjesto === 0 || g.mjesto === 1 ? -1 : 1
  if (!o || !S || tijelo.classList.contains('bez3d')) return spreda
  const [a, c] = [S.projekcija(i, 0, 0.5, 0.6), S.projekcija(i, o.duzina, 0.5, 0.6)]
  if (a[2] > 1 || c[2] > 1 || Math.abs(a[0] - c[0]) < 24) return spreda
  return a[0] < c[0] ? spreda : spreda === 1 ? -1 : 1
}
function traka() {
  alat.hidden = !iz
  tijelo.classList.toggle('mijenja', !!iz)
  nadji('[data-mijenjaj]').textContent = iz ? T.gotovo : T.mijenjajte
  const e = iz && elementNa(k(), iz)
  if (!iz || !e) return
  nadji('[data-el-ime]', alat).textContent = r.element(e.vrsta)
  mjera_()
  nadji('[data-el-staje]', alat).textContent = e.vrsta === 'ladice' ? r.staje(uLadicama(e.sirina)) : ''
  const l = lijevoJe(iz)
  ugasi(dugme('lijevo'), sljedece(k(), iz, l) === null)
  ugasi(dugme('desno'), sljedece(k(), iz, l === 1 ? -1 : 1) === null)
  const Z = zamjene(k(), iz)
  ugasi(dugme('zamijeni'), !Z.length)
  ugasi(dugme('ukloni'), !mozeUkloniti(k(), iz))
  ugasi(dugme('dodaj'), !!iz.gore)
  for (const m of ['zamijeni', 'dodaj'] as const) dugme(m).setAttribute('aria-expanded', String(meni === m))
  alatIzbor.hidden = !meni
  if (!meni) return
  alatIzbor.setAttribute('aria-label', meni === 'dodaj' ? T.desnoOd : T.umjesto)
  alatIzbor.replaceChildren(
    ...(meni === 'dodaj' ? dodaci(k(), iz.mjesto) : Z).map((v) => {
      const d = el('button', { type: 'button', 'data-vrsta': v })
      d.innerHTML = slicica(k(), v, !!iz?.gore)
      d.append(el('span', {}, r.element(v)))
      return d
    }),
  )
}
// širina: upis i strelice na centimetar, a dugmad na sljedećih punih 5 cm
const poljeSirine = nadji<HTMLInputElement>('[data-sirina]', alat)
let S_: number[] = []
function mjera_() {
  const e = iz && elementNa(k(), iz)
  if (!iz || !e) return
  S_ = sirine(k(), iz)
  if (document.activeElement !== poljeSirine || poljeSirine.value !== '') poljeSirine.value = String(e.sirina)
  poljeSirine.readOnly = S_.length < 2
  poljeSirine.setAttribute('aria-label', popuni(T.sirinaEl, { sta: r.element(e.vrsta) }))
  ugasi(dugme('uze'), !S_.some((x) => x < e.sirina))
  ugasi(dugme('sire'), !S_.some((x) => x > e.sirina))
}
/** „od 30 do 95 cm“, a za uređaje i mehanizme „45 ili 60 cm“. */
const mogucnosti = () => {
  const [a, c] = [S_[0] ?? 0, S_.at(-1) ?? 0]
  if (S_.length > 6 || (c - a + 1 === S_.length && S_.length > 1)) return popuni(T.odDo, { od: a, do: c })
  return popuni(T.samo, { cm: S_.join(', ') })
}
function naSirinu(cm: number) {
  const e = iz && elementNa(k(), iz)
  if (!iz || !e || cm === e.sirina) return
  const prije = k()
  // u dugačkom spisku širina prima se i najbliža upisanoj
  if (S_.length > 6 && !S_.includes(cm) && cm > (S_[0] ?? 0) && cm < (S_.at(-1) ?? 0))
    cm = S_.reduce((a, x) => (Math.abs(x - cm) < Math.abs(a - cm) ? x : a))
  const p = promijeniSirinu(prije, iz, cm)
  if (!p) return javi(S_.length > 1 ? `${T.neMozeSirina} ${mogucnosti()}` : zasto('sire'))
  primijeni(p)
  const ostali = promijenjeni(prije, p).map((x) => `${r.malo(r.element(x.vrsta))} ${x.sirina} cm`)
  reci(
    popuni(T.novaSirina, { sta: r.element(e.vrsta), cm }),
    ostali.length ? popuni(T.uzTo, { sta: ostali.join(', ') }) : '',
  )
}
/** Zašto je dugme ugašeno, kad se ipak dodirne. */
function zasto(radi: string): string {
  const e = iz && elementNa(k(), iz)
  if (!iz || !e) return ''
  if (radi === 'lijevo' || radi === 'desno') return T.neMozeDalje
  if (radi === 'dodaj') return T.dodajGore
  if (radi !== 'uze' && radi !== 'sire') return ''
  const moguce = (iz.gore ? DOZVOLJENE_GORE[e.vrsta as VrstaGornjeg] : DOZVOLJENE[e.vrsta as VrstaDonjeg]) ?? []
  if (moguce.length === 1) return popuni(T.stalnaSirina, { sta: r.element(e.vrsta), cm: e.sirina })
  if (radi === 'uze') return popuni(T.najuze, { cm: e.sirina })
  return `${popuni(T.najsire, { cm: e.sirina })} ${e.sirina < (moguce.at(-1) ?? 0) ? T.nemaOdakle : ''}`.trim()
}
const upisiSirinu = () => {
  const cm = uCentimetre(poljeSirine.value)
  if (cm) naSirinu(cm)
  const e = iz && elementNa(k(), iz)
  if (e) poljeSirine.value = String(e.sirina)
}
poljeSirine.addEventListener('change', upisiSirinu)
poljeSirine.addEventListener('focus', () => poljeSirine.select())
poljeSirine.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') upisiSirinu()
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault()
    korakSirine(e.key === 'ArrowUp', 1)
  }
})
function korakSirine(sire: boolean, korak = 5) {
  const e = iz && elementNa(k(), iz)
  if (!e) return
  const dalje = sire ? S_.filter((x) => x > e.sirina) : S_.filter((x) => x < e.sirina).reverse()
  const cm = dalje.find((x) => x % korak === 0) ?? dalje.at(-1)
  if (cm !== undefined) naSirinu(cm)
}
const pomjeriZa = (d: -1 | 1) => {
  const na = iz && sljedece(k(), iz, d)
  const p = iz && na !== null && premjesti(k(), iz, na)
  if (!p) return
  primijeni(p)
  recuGdje()
}
/** Poslije pomjeranja čitač čuje gdje je element sada. */
const recuGdje = () => {
  if (!iz) return
  const gornji = (nizNa(k(), iz.mjesto)?.gornji ?? []).map((e, i) => ({ ...e, i }))
  const redom = iz.gore
    ? (iz.mjesto === 0 || iz.mjesto === 1 ? gornji : gornji.reverse()).filter((e) => !jeProlazan(e.vrsta))
    : slijeva(k(), iz.mjesto)
  const i = redom.findIndex((x) => x.i === iz?.i)
  const e = redom[i]
  if (e) javi(popuni(T.sadaJe, { sta: r.element(e.vrsta), i: i + 1, n: redom.length }))
}
alat.addEventListener('click', (d) => {
  const c = (d.target as Element).closest<HTMLElement>('button')
  if (!c || !iz) return
  if (ugaseno(c)) return javi(zasto(c.dataset.radi ?? ''))
  const v = c.dataset.vrsta as VrstaDonjeg | VrstaGornjeg | undefined
  if (v) {
    const p = meni === 'dodaj' ? dodaj(k(), iz, v as VrstaDonjeg) : zamijeni(k(), iz, v)
    if (!p) return javi(T.nemaMjesta)
    const poruka = meni === 'dodaj' ? T.dodato : T.zamijenjeno
    const odakle = meni
    meni = null
    primijeni(p)
    reci(popuni(poruka, { sta: r.malo(r.element(v)), cm: elementNa(k(), p.gdje)?.sirina ?? 0 }))
    if (odakle) dugme(odakle).focus()
    return
  }
  const radi = c.dataset.radi
  if (radi === 'gotovo') {
    izaberi(null)
    nadji('[data-mijenjaj]').focus()
  } else if (radi === 'lijevo') pomjeriZa(lijevoJe(iz))
  else if (radi === 'desno') pomjeriZa(lijevoJe(iz) === 1 ? -1 : 1)
  else if (radi === 'uze' || radi === 'sire') korakSirine(radi === 'sire')
  else if (radi === 'zamijeni' || radi === 'dodaj') {
    meni = meni === radi ? null : radi
    traka()
  } else if (radi === 'ukloni') skloni()
})
function skloni() {
  if (!iz) return
  const sta = r.malo(r.element(elementNa(k(), iz)?.vrsta ?? 'vrata'))
  const p = ukloni(k(), iz)
  if (!p) return
  meni = null
  primijeni(p)
  reci(popuni(T.uklonjeno, { sta }), p.prazno ? popuni(T.ostaloPrazno, { cm: p.prazno }) : '')
}
nadji('[data-mijenjaj]').addEventListener('click', () => {
  if (iz) return izaberi(null)
  const prvi = slijeva(k(), zid).find((e) => e.vrsta !== 'ugaoni' && e.vrsta !== 'popuna' && e.vrsta !== 'praznina')
  izaberi({ mjesto: zid, i: prvi?.i ?? 0 })
})

// nacrt: klik bira, strelice idu kroz elemente, sa Shift pomjeraju, Delete uklanja
nacrt.addEventListener('keydown', (e) => {
  const g = (e.target as Element).getAttribute('data-gore')
  if (g !== null) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      izaberi(iz?.gore && iz.i === Number(g) ? null : { mjesto: zid, i: Number(g), gore: true })
      nacrt.querySelector<SVGElement>(`[data-gore="${g}"]`)?.focus()
    } else if (e.key === 'Delete' && iz?.gore) skloni()
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      const d = (e.key === 'ArrowLeft') === (zid === 0 || zid === 1) ? -1 : 1
      const moj: Gdje = { mjesto: zid, i: Number(g), gore: true }
      const na = e.shiftKey ? sljedece(k(), moj, d) : null
      const p = na !== null && premjesti(k(), moj, na)
      if (p) {
        primijeni(p)
        nacrt.querySelector<SVGElement>(`[data-gore="${p.gdje.i}"]`)?.focus()
        recuGdje()
      } else if (!e.shiftKey) {
        // redom kojim stoje; ono što se ne bira preskače se
        const svi_ = svi<SVGElement>('[data-gore]', nacrt).map((x) => Number(x.getAttribute('data-gore')))
        const n = d === 1 ? svi_.find((x) => x > moj.i) : svi_.findLast((x) => x < moj.i)
        if (n === undefined) return
        if (iz) izaberi({ mjesto: zid, i: n, gore: true })
        nacrt.querySelector<SVGElement>(`[data-gore="${n}"]`)?.focus()
      }
    }
    return
  }
  const i = Number((e.target as Element).getAttribute('data-el') ?? Number.NaN)
  if (Number.isNaN(i)) return
  const redom = zadnji?.redom.map((x) => x.i) ?? []
  const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
  if (s) {
    e.preventDefault()
    const n = redom[redom.indexOf(i) + s]
    if (n === undefined) return
    if (e.shiftKey) {
      const p = premjesti(k(), { mjesto: zid, i }, n)
      if (!p) return
      primijeni(p)
      nacrt.querySelector<SVGElement>(`[data-el="${n}"]`)?.focus()
      recuGdje()
    } else {
      if (iz) izaberi({ mjesto: zid, i: n })
      nacrt.querySelector<SVGElement>(`[data-el="${n}"]`)?.focus()
    }
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    izaberi(iz?.i === i && iz.mjesto === zid ? null : { mjesto: zid, i })
  } else if (e.key === 'Delete' && iz) skloni()
})

// ---------- prevlačenje elementa, isto na nacrtu i u 3D-u ----------
type Vuca = { k0: Kuhinja; g0: Gdje; spoj: string; na: number; mjesta: { na: number; x: number; p: Potez }[] }
let vuca: Vuca | null = null
const isti = (a: Gdje | null, c: Gdje) => !!a && a.mjesto === c.mjesto && a.i === c.i && !a.gore === !c.gore
/** Sredina elementa duž niza, u centimetrima. */
const sredina = (kuh: Kuhinja, g: Gdje) => {
  const n = nizNa(kuh, g.mjesto)
  const red: readonly Element_[] = (g.gore ? n?.gornji : n?.donji) ?? []
  const e = n && polozaji(n, red)[g.i]
  return e ? (e.od + e.do) / 2 : 0
}
const pocniVucu = (g: Gdje) => {
  if (!isti(iz, g)) izaberi(g)
  const k0 = k()
  const n = nizNa(k0, g.mjesto)
  const mjesta: Vuca['mjesta'] = ((g.gore ? n?.gornji : n?.donji) ?? []).flatMap((_, na) => {
    const p = na === g.i ? { kuhinja: k0, gdje: g } : premjesti(k0, g, na)
    return p ? [{ na, x: sredina(p.kuhinja, p.gdje), p }] : []
  })
  vuca = { k0, g0: g, spoj: `vuca-${performance.now()}`, na: g.i, mjesta }
  vuce = true
}
/** Ostali prave mjesto: bira se položaj čija je sredina najbliža pokazivaču. */
const vuciZa = (cm: number) => {
  const v = vuca
  if (!v?.mjesta.length) return
  const cilj = sredina(v.k0, v.g0) + cm
  const naj = v.mjesta.reduce((a, c) => (Math.abs(c.x - cilj) < Math.abs(a.x - cilj) ? c : a))
  if (naj.na === v.na) return
  v.na = naj.na
  primijeni(naj.p, { spoj: v.spoj })
}
const zavrsiVucu = (otkazano: boolean) => {
  const v = vuca
  vuca = null
  vuce = false
  if (!v) return
  if (otkazano && v.na !== v.g0.i) {
    I.vrati()
    iz = v.g0
  }
  osvjezi()
  // fokus prati element koji je pomjeren
  if (iz && nacrt.contains(document.activeElement))
    nacrt.querySelector<SVGElement>(`[data-${iz.gore ? 'gore' : 'el'}="${iz.i}"]`)?.focus({ preventScroll: true })
  if (!otkazano && v.na !== v.g0.i) recuGdje()
}
{
  let g: Gdje | null = null
  let smjer = 1
  povuci(
    nacrt,
    {
      pocni(e) {
        const [i, gore] = ['data-el', 'data-gore'].map((x) => (e.target as Element).getAttribute(x))
        if (!i && !gore) return false
        g = gore ? { mjesto: zid, i: Number(gore), gore: true } : { mjesto: zid, i: Number(i) }
        smjer = zid === 0 || zid === 1 ? 1 : -1
        return true
      },
      pomjeri(dx, _dy, e) {
        if (!g || e.pointerType === 'touch') return
        if (!vuca) pocniVucu(g)
        vuciZa((dx / (zadnji?.m ?? 100)) * 100 * smjer)
      },
      kraj(pomjereno, otkazano) {
        if (vuca) zavrsiVucu(otkazano)
        else if (!pomjereno && !otkazano && g) izaberi(isti(iz, g) ? null : g)
      },
    },
    PRAG,
  )
}

// ---------- upozorenje na samom mjestu ----------
const upoz = nadji('#upozorenje')
const tacka = nadji('#tacka')
let satIspravke = 0
function upozori() {
  const u = greske[0]
  tacka.hidden = !u
  upoz.hidden = !u || bezUpozorenja || vuce
  clearTimeout(satIspravke)
  if (!u) return
  const s = r.upozorenje(k(), u)
  tacka.setAttribute('aria-label', popuni(T.problem, { tekst: s }))
  const p = nadji('[data-up-tekst]', upoz)
  if (p.textContent !== s) p.textContent = s
  nadji('[data-up-jos]', upoz).textContent = greske.length > 1 ? popuni(T.josUpozorenja, { n: greske.length - 1 }) : ''
  // ispravka se traži kad kupac stane, da pomjeranje ostane brzo
  const zaKoga = k()
  satIspravke = window.setTimeout(
    () => {
      if (zaKoga !== k()) return
      ispravka = ispravi(k(), u)
      nadji('[data-ispravi]', upoz).hidden = !ispravka
      nadji('[data-up-uputstvo]', upoz).textContent = ispravka ? '' : r.uputstvo(u)
    },
    vuce ? 300 : 30,
  )
}
nadji('[data-ispravi]', upoz).addEventListener('click', () => {
  if (!ispravka) return
  const { kuhinja, promjene } = ispravka
  ispravka = null
  iz = null
  postavi(kuhinja, { kadar: true })
  javi(promjene.map(r.izmjena).join(' '))
  nadji('[data-vrati]').focus({ preventScroll: true })
})
tacka.addEventListener('click', () => {
  bezUpozorenja = !upoz.hidden
  upoz.hidden = bezUpozorenja
})

// ---------- izbori ----------
nadji('.izbor').addEventListener('click', (e) => {
  const x = (e.target as Element).closest<HTMLElement>('[role=radio]')
  const g = x?.closest<HTMLElement>('[role=radiogroup]')
  const v = x?.dataset.v
  if (!g || !v) return
  const kuh = k()
  const d = g.dataset
  if (d.polje !== undefined) {
    if (kuh.izbor[d.polje as Polje] !== v) postavi(saIzborom(d.polje as Polje, v))
    V.uradjeno(2)
  } else if (d.led !== undefined) {
    if (kuh.izbor.led !== (v === 'da')) postavi({ ...kuh, izbor: { ...kuh.izbor, led: v === 'da' } })
  } else if (d.ambijent !== undefined) {
    if (kuh.izbor.ambijent !== v) postavi({ ...kuh, izbor: { ...kuh.izbor, ambijent: v as Izbor['ambijent'] } })
  } else if (d.klase !== undefined) {
    const klasa = KLASE.find((q) => q === v)
    if (klasa && klasa !== kuh.uredjaji.klasa) postavi({ ...kuh, uredjaji: { ...kuh.uredjaji, klasa } })
  } else if (d.ostrvo !== undefined && (v === 'da') !== (kuh.oblik === 'ostrvo')) {
    const n = saOstrvom(kuh, v === 'da')
    if ('razlog' in n) return javi(r.razlog(n.razlog))
    iz = null
    postavi(n.kuhinja, { kadar: true })
  }
})
nadji('[data-sa-uredjajima]').addEventListener('change', (e) => {
  postavi({ ...k(), uredjaji: { ...k().uredjaji, uCijeni: (e.target as HTMLInputElement).checked } })
})
radioTipke()

const vratiPonovi = (nazad: boolean) => {
  const prije = k()
  const n = nazad ? I.vrati() : I.ponovi()
  if (!n) return
  iz = null
  const mjere = (x: Kuhinja) => JSON.stringify([x.prostor, x.nizovi.map((q) => [q.mjesto, q.pocetak, q.duzina])])
  osvjezi(mjere(prije) !== mjere(n))
}
nadji('[data-vrati]').addEventListener('click', () => vratiPonovi(true))
nadji('[data-ponovi]').addEventListener('click', () => vratiPonovi(false))

// ---------- račun ----------
const racun = nadji('#racun')
const dugmeRacuna = nadji('[data-otvori-cijenu]')
const otvoriRacun = (da: boolean) => {
  racun.hidden = !da
  dugmeRacuna.setAttribute('aria-expanded', String(da))
}
dugmeRacuna.addEventListener('click', () => otvoriRacun(!!racun.hidden))
document.addEventListener('pointerdown', (e) => {
  const c = e.target as Node
  if (!racun.hidden && !racun.contains(c) && !dugmeRacuna.contains(c)) otvoriRacun(false)
})
nadji('[data-vodic]').addEventListener('click', () => {
  izaberi(null)
  V.pokreni()
})
for (const d of svi('[data-kopiraj]'))
  d.addEventListener('click', () => {
    uAdresu()
    kopiraj(
      location.href,
      () => javi(T.kopirano),
      () => prompt(T.link, location.href),
    )
  })

addEventListener('keydown', (e) => {
  const upis = (e.target as Element).matches?.('input:not([type=range]):not([type=checkbox]),select,textarea')
  if (e.key === 'Escape') {
    if (savjet.otvoren()) savjet.zatvori()
    else if (!racun.hidden) {
      otvoriRacun(false)
      dugmeRacuna.focus()
    } else if (meni) {
      const m = meni
      meni = null
      traka()
      dugme(m).focus()
    } else if (iz) izaberi(null)
    return
  }
  if (!(e.ctrlKey || e.metaKey) || upis) return
  const z = e.key.toLowerCase()
  if (z !== 'z' && z !== 'y') return
  e.preventDefault()
  vratiPonovi(z === 'z' && !e.shiftKey)
})
addEventListener('hashchange', () => {
  const l = izLinka(j)
  if (!l) return
  if (l.k) {
    iz = null
    postavi(l.k, { kadar: true })
  }
  if (l.poruka) javi(l.poruka)
})
addEventListener('pagehide', uAdresu)

// ---------- savjetnik ----------
const savjet = savjetnik(j, k, (nova) => {
  iz = null
  postavi(nova, { kadar: true })
  javi(t.sav.javi)
})

// ---------- 3D ----------
const scenaEl = nadji('#scena')
const platno = nadji<HTMLCanvasElement>('#platno')
const kota = nadji<SVGPathElement>('#kota')
const obris = nadji<SVGPathElement>('#obris')
const sjena = nadji<SVGPathElement>('#ostrvo-crtez')
const mjera = nadji('#mjera')
const rucka = nadji<HTMLButtonElement>('#rucka')
const hoda = () => tijelo.classList.contains('hoda')

/** Krajevi aktivnog niza u okviru, i koji je slobodan: za njega se vuče. */
function linijaZida() {
  const kuh = k()
  const okv = okviri(kuh)
  const i = okv.findIndex((o) => o.niz.mjesto === zid)
  const o = okv[i]
  if (!o?.donji.length) return null
  const [a, c] = [o.donji[0]?.a ?? 0, o.donji.at(-1)?.b ?? 0]
  const L = zid === 0 || zid === 2 ? kuh.prostor.sirina : 0
  const naPocetku = !!L && o.niz.pocetak > 0 && o.niz.pocetak + o.niz.duzina === L
  const obrnuto = zid === 2 || zid === 3 || zid === 'ostrvo'
  const uKraju = naPocetku === obrnuto
  const y = o.ostrvo ? PLOCA_V + 0.16 : vrhKuhinje(kuh.prostor.visina) + 0.06
  return { i, a, c, y, slobodan: uKraju ? c : a, drugi: uKraju ? a : c, pola: o.ostrvo }
}
const stavi = (e: HTMLElement, x: number, y: number) => {
  e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
}
let trakaStrana = 0
function preko(p: Projekcija) {
  const kuh = k()
  const [w, h] = [platno.clientWidth, platno.clientHeight]
  const u = (x: number, m: number) => Math.min(m - 30, Math.max(30, x))
  const l = linijaZida()
  if (l) {
    const [q, s, z] = [p(l.i, l.a, l.y, 0.6), p(l.i, l.c, l.y, 0.6), p(l.i, l.slobodan, l.y, 0.6)]
    const vidi = q[2] < 1 && s[2] < 1
    kota.setAttribute('d', vidi ? `M${q[0]},${q[1]}L${s[0]},${s[1]}` : '')
    mjera.style.visibility = rucka.style.visibility = vidi ? '' : 'hidden'
    const n = nizNa(kuh, zid)?.duzina ?? 0
    mjera.textContent = b.metar(n)
    stavi(mjera, u((q[0] + s[0]) / 2, w) - mjera.offsetWidth / 2, Math.max(4, u((q[1] + s[1]) / 2, h) - 15))
    stavi(rucka, u(z[0], w), u(z[1], h))
    const [od, doo] = granice(kuh, zid)
    for (const [ime_, v] of Object.entries({
      'aria-label': popuni(T.duzinaCm, { zid: r.mjesto(zid) }),
      'aria-valuemin': od,
      'aria-valuemax': doo,
      'aria-valuenow': n,
      'aria-valuetext': b.metar(n),
    }))
      rucka.setAttribute(ime_, String(v))
  }
  obris.setAttribute('d', iz ? put_(uglovi(iz, p)) : '')
  sjena.setAttribute('d', S && S.skriven() >= 0 ? ivice(S.skriven(), p) : '')
  const g = greske[0]?.elementi[0]
  if (g) {
    const t_ = uglovi(g, p)
    const [x, y] = [0, 1].map((d) => t_.reduce((s, q) => s + (q[d] as number), 0) / (t_.length || 1))
    if (t_.length) stavi(tacka, u(x as number, w), u(y as number, h))
  }
  // strane „lijevo“ i „desno“ prate pogled
  if (iz && lijevoJe(iz) !== trakaStrana) {
    trakaStrana = lijevoJe(iz)
    traka()
  }
  tlocrt()
}
const put_ = (t_: number[][]) => (t_.length ? `M${t_.map((q) => `${q[0]},${q[1]}`).join('L')}Z` : '')
/** Ostrvo koje se ne crta da ne bi zaklonilo izabrani element ostaje kao tanak crtež. */
function ivice(i: number, p: Projekcija): string {
  const o = okviri(k())[i]
  if (!o) return ''
  const nivo = (y: number) =>
    [
      [0, -OSTRVO_IZA],
      [o.duzina, -OSTRVO_IZA],
      [o.duzina, DUB],
      [0, DUB],
    ].map(([u, v]) => p(i, u as number, y, v as number))
  const [dno, ploca] = [nivo(0), nivo(PLOCA_V)]
  if ([...dno, ...ploca].some((q) => q[2] > 1)) return ''
  return put_(dno) + put_(ploca) + dno.map((q, n) => `M${q[0]},${q[1]}L${ploca[n]?.[0]},${ploca[n]?.[1]}`).join('')
}
/** Četiri ugla lica elementa na slici; prazno kad je iza kamere. */
function uglovi(g: Gdje, p: Projekcija): number[][] {
  const okv = okviri(k())
  const i = okv.findIndex((o) => o.niz.mjesto === g.mjesto)
  const e = (g.gore ? okv[i]?.gornji : okv[i]?.donji)?.find((x) => x.i === g.i)
  if (!e) return []
  const vrh = vrhKuhinje(k().prostor.visina)
  const [y0, y1] = g.gore ? [LIN, vrh] : [0.09, jeVisok(e.vrsta) ? vrh : 0.865]
  const v = g.gore ? 0.39 : 0.612
  const t_ = [
    [e.a, y0],
    [e.b, y0],
    [e.b, y1],
    [e.a, y1],
  ].map(([x, y]) => p(i, x as number, y as number, v))
  return t_.some((q) => q[2] > 1) ? [] : t_
}
const unutar = (t_: number[][], x: number, y: number) => {
  let da = false
  for (let i = 0, m = t_.length - 1; i < t_.length; m = i++) {
    const [a, c] = [t_[i] as number[], t_[m] as number[]]
    const [ax, ay, cx, cy] = [a[0], a[1], c[0], c[1]] as [number, number, number, number]
    if (ay > y !== cy > y && x < ((cx - ax) * (y - ay)) / (cy - ay) + ax) da = !da
  }
  return da
}
const naPlatnu = (e: PointerEvent): [number, number] => {
  const q = platno.getBoundingClientRect()
  return [e.clientX - q.left, e.clientY - q.top]
}
/** Koliko piksela na slici je jedan centimetar niza. */
const poCm = (i: number, u: number, y: number) => {
  if (!S) return [1, 0] as const
  const [a, c] = [S.projekcija(i, u, y, 0.6), S.projekcija(i, u + 0.1, y, 0.6)]
  return [(c[0] - a[0]) / 10, (c[1] - a[1]) / 10] as const
}
const uCm = ([x, y]: readonly [number, number], dx: number, dy: number) =>
  (dx * x + dy * y) / Math.max(0.01, x * x + y * y)

{
  // plava linija
  let sad: { cm: number; m: Mjesto; px: readonly [number, number]; znak: number; spoj: string } | null = null
  povuci(rucka, {
    pocni() {
      const l = linijaZida()
      const n = nizNa(k(), zid)
      if (!l || !n) return false
      const znak = (l.slobodan > l.drugi ? 1 : -1) * (l.pola ? 2 : 1)
      sad = { cm: n.duzina, m: zid, px: poCm(l.i, l.slobodan, l.y), znak, spoj: `linija-${performance.now()}` }
      vuce = true
      return true
    },
    pomjeri(dx, dy) {
      if (!sad) return
      const [od, doo] = granice(k(), sad.m)
      const cm = Math.min(doo, Math.max(od, Math.round((sad.cm + uCm(sad.px, dx, dy) * sad.znak) / 5) * 5))
      if (cm !== nizNa(k(), sad.m)?.duzina) duzina(sad.m, cm, { spoj: sad.spoj })
    },
    kraj(_p, otkazano) {
      const v = sad
      sad = null
      vuce = false
      if (otkazano && v && nizNa(k(), v.m)?.duzina !== v.cm) I.vrati()
      osvjezi(true)
    },
  })
  rucka.addEventListener('keydown', (e) => {
    const s = korakTipke(e)
    const n = nizNa(k(), zid)
    const [od, doo] = granice(k(), zid)
    const cilj = e.key === 'Home' ? od : e.key === 'End' ? doo : s && n ? n.duzina + s : null
    if (cilj === null) return
    e.preventDefault()
    if (!duzina(zid, Math.min(doo, Math.max(od, cilj)))) javi(T.neMoze)
  })
}
{
  // izabrani element se vuče mišem; dodir i dalje okreće sliku
  let px: readonly [number, number] = [1, 0]
  let strana = 1
  const gore = (e: PointerEvent) =>
    !!S && !!iz && e.pointerType !== 'touch' && !hoda() && unutar(uglovi(iz, S.projekcija), ...naPlatnu(e))
  povuci(
    platno,
    {
      pocni(e) {
        if (!iz || !gore(e)) return false
        e.stopImmediatePropagation()
        const okv = okviri(k())
        const i = okv.findIndex((o) => o.niz.mjesto === iz?.mjesto)
        const x = (iz.gore ? okv[i]?.gornji : okv[i]?.donji)?.find((q) => q.i === iz?.i)
        px = poCm(i, x ? (x.a + x.b) / 2 : 0, iz.gore ? 1.9 : 0.5)
        strana = iz.mjesto === 0 || iz.mjesto === 1 ? 1 : -1
        return true
      },
      pomjeri(dx, dy) {
        if (!vuca && iz) pocniVucu(iz)
        vuciZa(uCm(px, dx, dy) * strana)
      },
      kraj(pomjereno, otkazano) {
        if (vuca) return zavrsiVucu(otkazano)
        if (pomjereno || !iz) return
        S?.otvori(brNiza(iz.mjesto), iz.i, !!iz.gore)
        izaberi(null)
      },
    },
    PRAG,
    { capture: true },
  )
  scenaEl.addEventListener('pointermove', (e) => {
    if (!e.buttons && gore(e)) platno.style.cursor = 'ew-resize'
  })
}
function dodir(d: Dodir | null) {
  if (hoda()) return
  if (!d) return izaberi(null)
  const n = k().nizovi[d.niz]
  if (!n) return
  if (d.dio === 'ploca' || d.dio === 'obloga') {
    if (iz && telefon.matches) izaberi(null)
    nadji(`[data-grupa=${d.dio}]`).scrollIntoView({ block: 'start', behavior: smanjeno() ? 'instant' : 'smooth' })
    return
  }
  if (d.el === null) return
  const g: Gdje = { mjesto: n.mjesto, i: d.el, ...(d.gore ? { gore: true } : {}) }
  izaberi(isti(iz, g) ? null : g)
}

const stanje = nadji('#stanje')
function prekini(e?: unknown) {
  if (e) console.warn(e)
  if (tijelo.classList.contains('bez3d')) return
  S = null
  tijelo.classList.remove('spremno', 'hoda')
  tijelo.classList.add('bez3d')
  stanje.textContent = T.bez3d
  platno.hidden = true
  veliki.classList.remove('sakrij')
  crtezi()
}
const oznaciPogled = () => {
  for (const d of svi('[data-pogled]')) d.setAttribute('aria-pressed', String(d.dataset.pogled === pogled))
}
for (const d of svi('[data-pogled]'))
  d.addEventListener('click', () => {
    if (!S) return
    if (pogled === 'ladica') S.otvoriLadicu(false)
    pogled = d.dataset.pogled as typeof pogled
    oznaciPogled()
    izaberi(null)
    S.idi(pogled)
    if (pogled === 'ladica') S.otvoriLadicu(true)
  })
for (const d of svi('[data-setnja]'))
  d.addEventListener('click', () => {
    if (!S) return
    if (hoda()) S.setnja(false)
    else {
      izaberi(null)
      if (!S.setnja(true)) javi(T.bezSetnje)
    }
  })
for (const d of svi('[data-hod]')) {
  const s = d.dataset.hod as 'n'
  const idi = (da: boolean) => () => S?.hodaj(s, da)
  d.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    d.setPointerCapture(e.pointerId)
    S?.hodaj(s, true)
  })
  for (const x of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) d.addEventListener(x, idi(false))
  d.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && S?.hodaj(s, true))
  d.addEventListener('keyup', idi(false))
}
const dan = nadji<HTMLInputElement>('[data-dan]')
const pustiDan = () => {
  const v = Number(dan.value) / 100
  const sati = 7 + v * 14
  const s = `${Math.floor(sati)}:${sati % 1 >= 0.5 ? '30' : '00'}`
  dan.setAttribute('aria-valuetext', s)
  nadji('[data-sat]').textContent = s
  S?.dan(v)
}
dan.addEventListener('input', pustiDan)

/** Dugmad preko slike zauzimaju ivice; kuhinja se kadrira u ono što ostaje. */
const rub = () => {
  const h = scenaEl.clientHeight || 1
  const dolje = Math.max(nadji('.traka-d').offsetHeight, telefon.matches ? alat.offsetHeight : 0)
  const gore = 40
  return { x: 0, y: (dolje - gore) / 2, sx: 0.98, sy: 1 - (dolje + gore) / h }
}

// ---------- početak ----------
osvjezi()
new ResizeObserver(crtezi).observe(nacrt)
new ResizeObserver(crtezi).observe(scenaEl)
if (pocetnaPoruka) javi(pocetnaPoruka)
import('../3d/scena.ts')
  .then(async ({ ima3d, napraviScenu }) => {
    if (!ima3d()) return prekini()
    const s = await napraviScenu(platno, k(), {
      dodir,
      prati: preko,
      rub,
      prekid: () => prekini(),
      setnja: (da) => {
        tijelo.classList.toggle('hoda', da)
        if (!da) {
          pogled = 'cijela'
          oznaciPogled()
        }
      },
    })
    S = s
    pustiDan()
    tijelo.classList.add('spremno')
    stanje.textContent = ''
    traka()
    // kuhinja je možda promijenjena dok se 3D učitavao
    uSliku(true)
    // sa početne: „Otvorite ladicu u kuhinji“
    if (upit.get('pogled') === 'ladica') nadji('[data-pogled=ladica]').click()
  })
  .catch(prekini)
Object.assign(window, { __konf: { kuhinja: k, scena: () => S } })
