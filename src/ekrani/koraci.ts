// Četiri koraka: odgovori žive u kartici pregledača, prijedlozi se računaju iz njih.
import { vrhKuhinje } from '../3d/prostor.ts'
import { cjenovnik } from '../firma/cjenovnik.ts'
import { oprema } from '../firma/uredjaji.ts'
import { procitaj, zapisi } from '../kuhinja/link.ts'
import {
  duzinaZida,
  GRANICE,
  type Izbor,
  KLASE,
  type Kuhinja,
  OBLICI,
  type Oblik,
  type Otvor,
  type Prostor,
  preklapa,
  type Tacka,
  UREDJAJI,
  type Uredjaj,
  type Zid,
} from '../kuhinja/model.ts'
import { type Prijedlog, prijedlozi } from '../kuhinja/prijedlozi.ts'
import { staje } from '../kuhinja/raspored/oblici.ts'
import { spisak } from '../kuhinja/spisak.ts'
import { crtajPrazanZid, type PrazanZid } from '../nacrt/prazan.ts'
import { crtajTlocrt, poObliku } from '../nacrt/tlocrt.ts'
import { crtajZid } from '../nacrt/zid.ts'
import { javi } from '../ponasanje/javi.ts'
import { ostava } from '../ponasanje/ostava.ts'
import { korakTipke, povuci } from '../ponasanje/povuci.ts'
import { oznaci, radioTipke } from '../ponasanje/radio.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, put, tekst } from '../tekst/index.ts'
import { popuni, recenice } from '../tekst/recenice.ts'
import { el, nadji, svi, ucrtaj, ugaseno, ugasi } from './dom.ts'

type Sta = 'voda' | 'struja'
type Stanje = {
  oblik: Oblik
  prostor: Prostor
  otvori: Otvor[]
  klasa: (typeof KLASE)[number]
  vrste: Uredjaj[]
  voda: Tacka
  struja: Tacka
  izbor: Izbor
  korak: number
  /** Kupac je unio svoje mjere; do tada se mjere prilagođavaju obliku. */
  svoje: boolean
}
const KLJUC = 'koraci'
const j = (document.body.dataset.jezik ?? 'me') as Jezik
const t = tekst(j)
const T = t.koraci
const b = brojevi(j)
const r = recenice(j)

/** Mjere tipičnog stana u kojima taj oblik staje. */
const TIPICNO: Record<Oblik, Prostor> = {
  zid: { sirina: 330, dubina: 300, visina: 260 },
  L: { sirina: 330, dubina: 300, visina: 260 },
  U: { sirina: 330, dubina: 330, visina: 260 },
  paralelna: { sirina: 330, dubina: 270, visina: 260 },
  ostrvo: { sirina: 420, dubina: 480, visina: 260 },
}
const pocetno = (): Stanje => ({
  oblik: 'zid',
  prostor: TIPICNO.zid,
  otvori: [],
  klasa: 'srednja',
  vrste: [...UREDJAJI],
  voda: { zid: 0, od: 100 },
  struja: { zid: 0, od: 250 },
  izbor: {
    front: 'ravni',
    boja: 'maslina',
    bojaGore: 'maslina',
    ploca: 'kamen',
    obloga: 'obloga-kamen',
    rucka: 'zlijeb',
    sudopera: 'podgradna',
    slavina: 'bronza',
    pod: 'pod-hrast',
    zid: 'zid-bijela',
    led: true,
    ambijent: 'jutro',
  },
  korak: 1,
  svoje: false,
})
const izKuhinje = (k: Kuhinja): Stanje => ({
  oblik: k.oblik,
  prostor: k.prostor,
  otvori: k.otvori,
  klasa: k.uredjaji.klasa,
  vrste: k.uredjaji.vrste,
  voda: k.voda,
  struja: k.struja,
  izbor: k.izbor,
  korak: 1,
  svoje: true,
})
const spremiste = ostava('sessionStorage')
function ucitaj(): Stanje {
  const z = new URLSearchParams(location.hash.slice(1)).get('k')
  if (z) {
    history.replaceState(null, '', location.pathname)
    const p = procitaj(z)
    if ('kuhinja' in p) return izKuhinje(p.kuhinja)
    javi(t.konf[p.greska])
  }
  try {
    const s = JSON.parse(spremiste?.getItem(KLJUC) ?? 'null') as Partial<Stanje> | null
    // nepotpun ili tuđ zapis se ne koristi
    if (s && OBLICI.includes(s.oblik as Oblik) && s.prostor && s.voda && s.struja && s.izbor && s.otvori && s.vrste)
      return { ...pocetno(), ...s }
  } catch {
    // počinje se ispočetka
  }
  return pocetno()
}
let s = ucitaj()
let sta: Sta = 'voda'
const sacuvaj = () => {
  try {
    spremiste?.setItem(KLJUC, JSON.stringify(s))
  } catch {
    // bez čuvanja koraci i dalje rade
  }
}
const mjerila = (oblik = s.oblik) => ({ oblik, prostor: s.prostor, otvori: s.otvori })
const izmijeni = (n: Partial<Stanje>) => {
  s = { ...s, ...n }
  uRed()
  sacuvaj()
  crtaj()
}
/** Voda i struja ostaju na zidu i kad se zid skrati. */
function uRed() {
  for (const x of ['voda', 'struja'] as const) {
    const L = duzinaZida(s.prostor, s[x].zid)
    if (s[x].od > L) s = { ...s, [x]: { ...s[x], od: L } }
  }
}

// ---------- otvori: provjera ----------
const greskaOtvora = (o: Otvor, i: number): string => {
  const L = duzinaZida(s.prostor, o.zid)
  if (o.sirina < 40 || o.sirina > L) return popuni(T.granica, { od: 40, do: L })
  if (o.od + o.sirina > L) return `${popuni(T.granica, { od: 0, do: L - o.sirina })}`
  if (o.visina < 30 || o.parapet + o.visina > s.prostor.visina)
    return popuni(T.granica, { od: 30, do: s.prostor.visina - o.parapet })
  return s.otvori.some((x, n) => n !== i && x.zid === o.zid && preklapa(o.od, o.od + o.sirina, x.od, x.od + x.sirina))
    ? T.preklop
    : ''
}
const otvoriDobri = () => s.otvori.every((o, i) => !greskaOtvora(o, i))
const mjereDobre = () => !nadji('[data-mjere] [aria-invalid=true]')
/** Do kog koraka se smije: poslije drugog tek kad mjere i oblik idu zajedno. */
const smije = (n: number) => n <= 2 || (mjereDobre() && otvoriDobri() && !staje(mjerila()))

// ---------- crtanje ----------
const plan = nadji<SVGSVGElement>('#prostor')
const zidCrtez = nadji<SVGSVGElement>('#zid-vs')
const rucA = nadji<HTMLButtonElement>('#ruc-a')
let zadnjiZid: PrazanZid | null = null
let mPlana = 1

function crtaj() {
  // 1. oblici
  oznaci(nadji('.obl-m'), (x) => x.dataset.oblik === s.oblik)
  for (const o of svi('.obl')) {
    const oblik = o.dataset.oblik as Oblik
    const razlog = s.svoje ? staje(mjerila(oblik)) : null
    ugasi(o, !!razlog)
    nadji('[data-razlog]', o).textContent = razlog ? r.razlog(razlog) : ''
    const p = s.svoje ? s.prostor : TIPICNO[oblik]
    ucrtaj(nadji<SVGSVGElement>('svg', o), 130, 74, crtajTlocrt(p, [], poObliku(oblik, p), { w: 130, h: 74 }).svg)
  }
  // 2. mjere
  for (const p of svi<HTMLInputElement>('[data-mjere] input')) {
    if (p.getAttribute('aria-invalid') === 'true') continue
    const v = String(s.prostor[p.name as keyof Prostor])
    if (document.activeElement !== p && p.value !== v) p.value = v
  }
  const razlog = staje(mjerila())
  nadji('[data-ne-staje]').textContent = razlog ? popuni(T.neStaje, { razlog: r.razlog(razlog) }) : ''
  const predji = nadji('[data-predji]')
  predji.hidden = !razlog?.najblizi
  if (razlog?.najblizi) {
    const o = t.oblici[razlog.najblizi]
    predji.textContent = popuni(T.predji, { oblik: o.length > 1 ? r.malo(o) : o })
    predji.dataset.predji = razlog.najblizi
  }
  const losi = s.otvori.map(greskaOtvora)
  nadji('[data-greska-otvora]').textContent = losi.find(Boolean) ?? ''
  svi('[data-otvori] li').forEach((li, i) => {
    li.toggleAttribute('data-lose', !!losi[i])
  })
  // 3. uređaji
  oznaci(nadji('[data-korak="3"] .klase'), (x) => x.dataset.klasa === s.klasa)
  for (const x of svi('[data-klasa]'))
    nadji('span', x).textContent = b.evra(
      s.vrste.reduce((z, v) => z + (cjenovnik.uredjaji[x.dataset.klasa ?? '']?.[v] ?? 0), 0),
    )
  for (const x of svi<HTMLInputElement>('[data-vrsta]')) x.checked = s.vrste.includes(x.dataset.vrsta as Uredjaj)
  // 4. voda i struja
  for (const d of svi('[data-sta]')) d.setAttribute('aria-pressed', String(d.dataset.sta === sta))
  for (const x of ['voda', 'struja'] as const) {
    nadji<HTMLSelectElement>(`[data-zid=${x}]`).value = String(s[x].zid)
    const v = nadji<HTMLInputElement>(`[data-vs=${x}]`)
    const L = duzinaZida(s.prostor, s[x].zid)
    v.max = String(L)
    v.value = String(s[x].od)
    v.style.setProperty('--v', String(s[x].od / L))
    v.setAttribute('aria-valuetext', `${s[x].od} cm`)
    nadji(`[data-cm=${x}]`).textContent = `${s[x].od} cm`
  }
  // sažetak i dugmad
  const pisi = (k: string, v: string) => {
    nadji(`[data-s=${k}]`).textContent = v
  }
  pisi('oblik', t.oblici[s.oblik])
  pisi('prostor', `${b.metar(s.prostor.sirina)} × ${b.metar(s.prostor.dubina)}`)
  pisi('uredjaji', oprema.klase.find((x) => x.id === s.klasa)?.ime[j] ?? '')
  pisi('voda', popuni(T.vodaNa, { cm: s.voda.od }))
  for (const d of svi('[data-idi]')) ugasi(d, !smije(Number(d.dataset.idi)))
  ugasi(nadji('[data-dalje]'), !smije(s.korak + 1))
  crtezi()
}
function crtezi() {
  const [w, h] = [plan.clientWidth, plan.clientHeight]
  if (w && h) {
    const c = crtajTlocrt(s.prostor, s.otvori, poObliku(s.oblik, s.prostor), {
      w,
      h,
      metar: b.metar,
      ...(s.korak > 2 ? { voda: s.voda, struja: s.struja } : {}),
    })
    ucrtaj(plan, w, h, c.svg)
    mPlana = c.m
    const q = plan.getBoundingClientRect()
    const o = (rucA.parentElement as HTMLElement).getBoundingClientRect()
    rucA.style.transform = `translate(${q.left - o.left + c.X + s.prostor.sirina * c.m}px,${q.top - o.top + c.Y - 18}px)`
    rucA.hidden = s.korak !== 2
    rucA.setAttribute('aria-valuenow', String(s.prostor.sirina))
    rucA.setAttribute('aria-valuetext', b.metar(s.prostor.sirina))
  }
  const [zw, zh] = [zidCrtez.clientWidth, zidCrtez.clientHeight]
  if (zw && zh) {
    const { zid } = s[sta]
    zadnjiZid = crtajPrazanZid(s.prostor, s.otvori, zid, {
      w: zw,
      h: zh,
      voda: s.voda.zid === zid ? s.voda.od : null,
      struja: s.struja.zid === zid ? s.struja.od : null,
      metar: b.metar,
    })
    ucrtaj(zidCrtez, zw, zh, zadnjiZid.svg)
    zidCrtez.setAttribute('aria-label', popuni(T.zidCrtez, { zid: r.mjesto(zid) }))
  }
}

// ---------- kretanje ----------
function prikazi(fokus: boolean) {
  document.body.dataset.n = String(s.korak)
  for (const x of svi('[data-korak]')) x.hidden = Number(x.dataset.korak) !== s.korak
  for (const d of svi('[data-idi]')) {
    const n = Number(d.dataset.idi)
    d.classList.toggle('proslo', n < s.korak)
    if (n === s.korak) d.setAttribute('aria-current', 'step')
    else d.removeAttribute('aria-current')
  }
  nadji('[data-nazad]').hidden = s.korak === 1
  const dalje = nadji('[data-dalje]')
  dalje.hidden = s.korak === 5
  dalje.textContent = s.korak === 4 ? T.slozite : T.dalje
  crtaj()
  if (s.korak === 5) slozi()
  const naslov = nadji(`[data-korak="${s.korak}"] h2`)
  if (fokus) naslov.focus({ preventScroll: true })
  nadji('.k-lijevo').scrollTop = 0
  nadji('.k-pred').scrollTop = 0
  nadji('.tok-k [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' })
}
function idi(n: number, nova = true) {
  if (n < 1 || n > 5 || n === s.korak) return
  if (!smije(n)) {
    if (s.korak !== 2) idi(2)
    return
  }
  s = { ...s, korak: n }
  sacuvaj()
  if (nova) history.pushState({ korak: n }, '')
  prikazi(true)
}
addEventListener('popstate', (e) => {
  const n = (e.state as { korak?: number } | null)?.korak
  if (n && smije(n)) idi(n, false)
})
for (const d of svi('[data-idi]')) d.addEventListener('click', () => ugaseno(d) || idi(Number(d.dataset.idi)))
nadji('[data-nazad]').addEventListener('click', () => idi(s.korak - 1))
nadji('[data-dalje]').addEventListener('click', (e) => {
  if (!ugaseno(e.currentTarget as Element)) return idi(s.korak + 1)
  // ne može dalje: pokaže se šta treba popraviti
  const g = svi('.greska', nadji(`[data-korak="${s.korak}"]`)).find((x) => x.textContent)
  if (g) g.scrollIntoView({ block: 'center' })
  else if (s.korak !== 2) idi(2)
})

// ---------- 1. oblik ----------
const uzmiOblik = (oblik: Oblik) => {
  if (s.svoje) return izmijeni({ oblik })
  const prostor = TIPICNO[oblik]
  const naZidu = (x: Tacka) => ({ ...x, od: Math.min(x.od, duzinaZida(prostor, x.zid)) })
  izmijeni({ oblik, prostor, voda: naZidu(s.voda), struja: naZidu(s.struja) })
}
nadji('.obl-m').addEventListener('click', (e) => {
  const o = (e.target as Element).closest<HTMLElement>('.obl')
  if (o && !ugaseno(o)) uzmiOblik(o.dataset.oblik as Oblik)
})
nadji('[data-predji]').addEventListener('click', (e) => {
  uzmiOblik((e.currentTarget as HTMLElement).dataset.predji as Oblik)
  nadji('[data-korak="2"] h2').focus({ preventScroll: true })
})
radioTipke()

// ---------- 2. prostor ----------
const broj = (p: HTMLInputElement) => Number(p.value.replace(/\D/g, '') || Number.NaN)
for (const p of svi<HTMLInputElement>('[data-mjere] input')) {
  const g = nadji(`#g-${p.name}`)
  const [od, doo] = GRANICE[p.name as keyof Prostor]
  const uzmi = (kraj: boolean) => {
    const v = broj(p)
    const dobro = v >= od && v <= doo
    // greška se piše tek kad kupac završi upis
    if (dobro || kraj) {
      if (dobro) p.removeAttribute('aria-invalid')
      else p.setAttribute('aria-invalid', 'true')
      g.textContent = dobro ? '' : popuni(T.granica, { od, do: doo })
    }
    if (dobro && v !== s.prostor[p.name as keyof Prostor])
      izmijeni({ prostor: { ...s.prostor, [p.name]: v }, svoje: true })
    else crtaj()
  }
  p.addEventListener('input', () => uzmi(false))
  p.addEventListener('change', () => uzmi(true))
}
nadji('[data-mjere]').addEventListener('submit', (e) => {
  e.preventDefault()
  ;(document.activeElement as HTMLElement | null)?.blur()
  if (smije(3)) idi(3)
})
nadji('[data-tipicno]').addEventListener('click', () => {
  for (const p of svi('[data-mjere] input')) p.removeAttribute('aria-invalid')
  for (const g of svi('[data-mjere] .greska')) g.textContent = ''
  izmijeni({ prostor: TIPICNO[s.oblik], otvori: [], svoje: false })
  otvoriLista()
  javi(T.tipicno)
})
const sirina = (v: number) => {
  const [od, doo] = GRANICE.sirina
  const n = Math.min(doo, Math.max(od, Math.round(v)))
  if (n !== s.prostor.sirina) izmijeni({ prostor: { ...s.prostor, sirina: n }, svoje: true })
}
{
  let [cm, m] = [0, 1]
  povuci(rucA, {
    pocni() {
      cm = s.prostor.sirina
      m = mPlana
      return true
    },
    // tlocrt je na sredini, pa se zid širi na obje strane
    pomjeri: (dx) => sirina(Math.round((cm + (dx * 2) / m) / 5) * 5),
    kraj: (_p, otkazano) => otkazano && sirina(cm),
  })
  rucA.addEventListener('keydown', (e) => {
    const k = korakTipke(e)
    const cilj = e.key === 'Home' ? 0 : e.key === 'End' ? 9999 : k ? s.prostor.sirina + k : null
    if (cilj === null) return
    e.preventDefault()
    sirina(cilj)
  })
}

const POLJA = [
  ['od', T.odUgla],
  ['sirina', T.siroko],
  ['parapet', T.odPoda],
  ['visina', T.visoko],
] as const
function otvoriLista() {
  nadji('[data-otvori]').replaceChildren(
    ...s.otvori.map((o, i) => {
      const ime = o.vrsta === 'vrata' ? T.vrata : T.prozor
      const promijeni = (n: Partial<Otvor>) =>
        izmijeni({ otvori: s.otvori.map((x, q) => (q === i ? { ...x, ...n } : x)), svoje: true })
      const zid = el(
        'select',
        { 'aria-label': `${ime}, ${T.naZidu}` },
        ...([0, 1, 2, 3] as const).map((z) => el('option', { value: String(z) }, r.mjesto(z))),
      )
      zid.value = String(o.zid)
      zid.addEventListener('change', () => promijeni({ zid: Number(zid.value) as Zid }))
      const polja = POLJA.filter(([f]) => o.vrsta === 'prozor' || f === 'od' || f === 'sirina').map(([f, n]) => {
        const p = el('input', { inputmode: 'numeric', maxlength: '3', autocomplete: 'off' })
        p.value = String(o[f])
        p.addEventListener('input', () => {
          const v = broj(p)
          if (!Number.isNaN(v)) promijeni({ [f]: v })
        })
        return el('label', {}, n, p)
      })
      const brisi = el('button', { type: 'button', class: 'brisi', 'aria-label': `${T.uklonite}, ${r.malo(ime)}` })
      brisi.textContent = T.uklonite
      brisi.addEventListener('click', () => {
        izmijeni({ otvori: s.otvori.filter((_, q) => q !== i) })
        otvoriLista()
        nadji(`[data-dodaj-o=${o.vrsta}]`).focus()
      })
      return el('li', {}, el('b', {}, ime), zid, ...polja, brisi)
    }),
  )
}
for (const d of svi('[data-dodaj-o]'))
  d.addEventListener('click', () => {
    const vrata = d.dataset.dodajO === 'vrata'
    const mjera = vrata
      ? { vrsta: 'vrata' as const, sirina: 90, parapet: 0, visina: 205 }
      : { vrsta: 'prozor' as const, sirina: 120, parapet: 95, visina: 130 }
    // prvo zidovi bez elemenata, pa prvo slobodno mjesto
    for (const zid of (vrata ? [2, 3, 1, 0] : [3, 1, 2, 0]) as Zid[]) {
      const L = duzinaZida(s.prostor, zid)
      const kraj = L - mjera.sirina
      for (let i = 0; i <= kraj; i += 5) {
        // vrata od lijevog ugla, a prozor od kraja, dalje od elemenata
        const od = vrata ? Math.min(kraj, i + 20) : Math.max(0, kraj - 20 - i)
        const o: Otvor = { ...mjera, zid, od }
        const otvori = [...s.otvori, o]
        if (greskaOtvora(o, otvori.length - 1) || staje({ ...mjerila(), otvori })) continue
        izmijeni({ otvori })
        otvoriLista()
        nadji('[data-otvori] li:last-child select').focus()
        return
      }
    }
    javi(T.nemaMjesta)
  })

// ---------- 3. uređaji ----------
nadji('[data-korak="3"] .klase').addEventListener('click', (e) => {
  const v = (e.target as Element).closest<HTMLElement>('[data-klasa]')?.dataset.klasa
  const klasa = KLASE.find((x) => x === v)
  if (klasa) izmijeni({ klasa })
})
for (const x of svi<HTMLInputElement>('[data-vrsta]'))
  x.addEventListener('change', () => {
    const v = x.dataset.vrsta as Uredjaj
    izmijeni({ vrste: UREDJAJI.filter((u) => (u === v ? x.checked : s.vrste.includes(u))) })
  })

// ---------- 4. voda i struja ----------
const uzmiSta = (v: Sta) => {
  sta = v
  crtaj()
}
for (const d of svi('[data-sta]')) d.addEventListener('click', () => uzmiSta(d.dataset.sta as Sta))
for (const x of ['voda', 'struja'] as const) {
  nadji(`[data-zid=${x}]`).addEventListener('change', (e) => {
    sta = x
    izmijeni({ [x]: { ...s[x], zid: Number((e.target as HTMLSelectElement).value) as Zid } })
  })
  nadji(`[data-vs=${x}]`).addEventListener('input', (e) => {
    sta = x
    izmijeni({ [x]: { ...s[x], od: Number((e.target as HTMLInputElement).value) } })
  })
}
{
  const naMjesto = (e: PointerEvent) => {
    const od = zadnjiZid?.od(e.clientX - zidCrtez.getBoundingClientRect().left)
    if (od !== undefined && od !== s[sta].od) izmijeni({ [sta]: { ...s[sta], od } })
  }
  povuci(zidCrtez, {
    pocni(e) {
      naMjesto(e)
      return true
    },
    pomjeri: (_x, _y, e) => naMjesto(e),
  })
}

// ---------- prijedlozi ----------
let slozeno = ''
function slozi() {
  const { korak: _k, ...ulaz } = s
  const kljuc = JSON.stringify(ulaz)
  if (kljuc === slozeno) return
  slozeno = kljuc
  for (const a of svi('[data-prijedlog]')) {
    nadji('.pred-sl', a).classList.add('ceka')
    nadji('img', a).hidden = true
  }
  // kratka pauza da se ekran prvo nacrta
  setTimeout(() => {
    if (slozeno !== kljuc) return
    const p = prijedlozi({
      oblik: s.oblik,
      prostor: s.prostor,
      otvori: s.otvori,
      voda: s.voda,
      struja: s.struja,
      izbor: s.izbor,
      uredjaji: { klasa: s.klasa, vrste: s.vrste, uCijeni: true },
      polazna: null,
    })
    const nema = 'razlog' in p
    nadji('[data-bez-prijedloga]').textContent = nema ? r.razlog(p.razlog, true) : ''
    nadji('.pred-m').hidden = nema
    if (nema) return
    for (const x of p) upisi(x)
    slike(p, kljuc).catch((e) => {
      console.warn(e)
      document.body.classList.add('bez3d')
    })
  }, 30)
}
const kartica = (v: Prijedlog['vrsta']) => nadji(`[data-prijedlog=${v}]`)
function upisi(p: Prijedlog) {
  const a = kartica(p.vrsta)
  const k = p.kuhinja
  nadji('[data-cijena]', a).textContent = b.raspon(p.cijena)
  nadji<HTMLAnchorElement>('[data-otvori-k]', a).href = `${put(j, 'napravite')}#k=${zapisi(k)}`
  nadji('[data-pomjereno]', a).replaceChildren(
    ...(p.promjene.length ? p.promjene.map(r.promjena) : [t.promjene.nista]).map((x) => el('li', {}, x)),
  )
  nadji('[data-spisak]', a).replaceChildren(...spisak(k).map((x) => el('li', {}, `${x.komada} × ${r.malo(r.red(x))}`)))
  const mjesta = nadji('[data-nacrti]', a)
  mjesta.replaceChildren()
  // svi zidovi u istoj razmjeri; najduži staje u širinu kartice
  const m = Math.min(0.8, (mjesta.clientWidth - 80) / Math.max(...k.nizovi.map((n) => n.duzina)))
  for (const n of k.nizovi) {
    const kote = n === k.nizovi[0] ? 74 : 0
    const f = el('figure')
    const crtez = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    crtez.setAttribute('role', 'img')
    crtez.setAttribute('aria-label', popuni(t.konf.izgledZida, { zid: r.mjesto(n.mjesto) }))
    f.append(crtez)
    if (k.nizovi.length > 1) f.append(el('figcaption', {}, r.mjesto(n.mjesto)))
    mjesta.append(f)
    const [w, h] = [kote + n.duzina * m + 4, vrhKuhinje(k.prostor.visina) * 100 * m + (kote ? 68 : 50)]
    crtez.style.width = `${w}px`
    crtez.style.height = `${h}px`
    ucrtaj(crtez, w, h, crtajZid(k, n.mjesto, { w, h, kote: !!kote, lijevo: true, metar: b.metar }).svg)
  }
}
/** Jedna skrivena 3D scena nacrta obje slike, pa se ugasi. */
async function slike(p: Prijedlog[], kljuc: string) {
  const { ima3d, napraviScenu } = await import('../3d/scena.ts')
  if (!ima3d()) {
    document.body.classList.add('bez3d')
    return
  }
  const platno = el('canvas')
  nadji('.iza').replaceChildren(platno)
  const prvi = p[0]
  if (!prvi) return
  const S = await napraviScenu(platno, prvi.kuhinja, { mirno: true })
  try {
    for (const x of p) {
      if (kljuc !== slozeno) return
      if (x !== prvi) await S.postavi(x.kuhinja)
      const a = kartica(x.vrsta)
      const slika = nadji<HTMLImageElement>('img', a)
      slika.src = S.slikaj({ w: 1280, h: 720 })
      slika.alt = popuni(T.slika, { koji: r.malo(T[x.vrsta]) })
      slika.hidden = false
      nadji('.pred-sl', a).classList.remove('ceka')
      await new Promise(requestAnimationFrame)
    }
  } finally {
    S.kraj()
    platno.remove()
  }
}

// ---------- početak ----------
uRed()
if (!smije(s.korak)) s = { ...s, korak: 2 }
history.replaceState({ korak: s.korak }, '')
otvoriLista()
prikazi(false)
new ResizeObserver(crtezi).observe(nadji('.k-crt'))
document.fonts.ready.then(crtezi)
