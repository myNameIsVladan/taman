// Početna: uvod i metar, zid koji se povlači, rečenica i nastavak posljednje kuhinje.
import { vrhKuhinje } from '../3d/prostor.ts'
import { kuhinje } from '../firma/kuhinje/index.ts'
import { cijena } from '../kuhinja/cijena.ts'
import { Istorija } from '../kuhinja/istorija.ts'
import { zapisi } from '../kuhinja/link.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { slozi } from '../kuhinja/raspored/oblici.ts'
import { imeKuhinje } from '../nacrt/sadrzaj.ts'
import { crtajZid } from '../nacrt/zid.ts'
import { NAJMANJI, procitajBudzet, upisiBudzet } from '../ponasanje/budzet.ts'
import { uEvre } from '../ponasanje/mjera.ts'
import { ostava, smanjeno } from '../ponasanje/ostava.ts'
import { korakTipke, povuci } from '../ponasanje/povuci.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, put, tekst } from '../tekst/index.ts'
import { popuni } from '../tekst/recenice.ts'
import { pokreniUvod } from '../uvod/uvod.ts'
import { nadji, svi, ucrtaj } from './dom.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const T = tekst(j).poc
const b = brojevi(j)
const NS = 'http://www.w3.org/2000/svg'
const st = (a: number, c: number, x: number) => Math.min(1, Math.max(0, (x - a) / (c - a)))

// ---------- uvod: rečenice i metar prate skrol ----------
const uvod = nadji('[data-uvod]')
const recenice = svi('.t', uvod).map((e) => ({ e, od: Number(e.dataset.od), do: Number(e.dataset.do) }))
const traka = nadji('.traka')
const skala = nadji<SVGSVGElement>('.traka svg')
const kuka = nadji('.kuka')
const broj = nadji('.kuka b')
const ZID = 420
let p = 0

const izvuci = () => {
  const w = skala.clientWidth
  const x = Math.max(broj.offsetWidth, w * p)
  traka.style.clipPath = `inset(0 ${w - x}px 0 0)`
  kuka.style.transform = `translateX(${x}px)`
  broj.textContent = b.metar(ZID * p)
}
const podijeli = () => {
  skala.textContent = ''
  const k = skala.clientWidth / ZID
  const [crtica, natpis] = k < 1.4 ? [10, 100] : [5, 50]
  for (let cm = 0; cm <= ZID; cm += crtica) {
    const x = String(Math.round(cm * k))
    const l = document.createElementNS(NS, 'line')
    for (const [i, v] of Object.entries({ x1: x, x2: x, y1: '0', y2: cm % 50 ? (cm % 10 ? '6' : '10') : '18' }))
      l.setAttribute(i, v)
    skala.append(l)
    if (!cm || cm % natpis || cm >= ZID) continue
    const n = document.createElementNS(NS, 'text')
    n.setAttribute('x', String(Math.round(cm * k) + 4))
    n.setAttribute('y', '30')
    n.textContent = String(cm)
    skala.append(n)
  }
  izvuci()
}
const promjena = (v: number) => {
  p = v
  for (const r of recenice) {
    const ulaz = r.od <= 0 ? 1 : st(r.od, r.od + 0.025, p)
    const izlaz = r.do >= 1 ? 0 : st(r.do - 0.025, r.do, p)
    const vidi = Math.min(ulaz, 1 - izlaz)
    r.e.style.opacity = String(vidi)
    r.e.style.transform = `translateY(${(1 - ulaz) * 14 - izlaz * 10}px)`
  }
  uvod.toggleAttribute('data-kraj', p > 0.93)
  izvuci()
}
if (!smanjeno()) {
  pokreniUvod({
    odjeljak: uvod,
    kadar: nadji('.kadar'),
    platno: nadji<HTMLCanvasElement>('#platno'),
    mjera: uvod.dataset.mjera ?? '',
    kreda: uvod.dataset.kreda ?? '#2B50C8',
    naPromjenu: promjena,
  })
  new ResizeObserver(podijeli).observe(skala)
}
nadji('[data-preskoci]').addEventListener('click', (e) => {
  e.preventDefault()
  nadji('#krecete').scrollIntoView({ behavior: 'instant' })
  nadji('#krecete h2').focus({ preventScroll: true })
})

// ---------- nastavite gdje ste stali ----------
const NE_SADA = 'ne-sada'
const posljednja = Istorija.sacuvana(ostava())
if (posljednja) {
  nadji('[data-posljednja]').textContent = imeKuhinje(posljednja, j)
  nadji('[data-nastavi-veza]').hidden = false
  const traje = ostava('sessionStorage')
  const okvir = nadji('[data-nastavi]')
  okvir.hidden = traje?.getItem(NE_SADA) === '1'
  nadji('button', okvir).addEventListener('click', () => {
    okvir.hidden = true
    nadji('#krecete h2').focus({ preventScroll: true })
    try {
      traje?.setItem(NE_SADA, '1')
    } catch {} // bez čuvanja se ponuda vrati pri sljedećem otvaranju
  })
}

// ---------- „Znam svoje mjere“: isti raspored kao u konfiguratoru ----------
const NAJMANJE = 240
const NAJVISE = 480
const VISINA = vrhKuhinje(260)
const okvirZida = nadji('#zid')
const crtez = nadji<SVGSVGElement>('svg', okvirZida)
const rucka = nadji('.zid-ruc', okvirZida)
const mjera = nadji('.zid-mj', okvirZida)
const maslina = kuhinje.find((k) => k.id === 'maslinasta')?.kuhinja as Kuhinja
let duzina = 335
let mjerilo = 1

const naZid = (cm: number): Kuhinja | null => {
  const r = slozi({
    oblik: 'zid',
    prostor: { sirina: cm, dubina: 360, visina: 260 },
    otvori: [],
    voda: { zid: 0, od: Math.round(cm * 0.4) },
    struja: { zid: 0, od: Math.round(cm * 0.75) },
    izbor: maslina.izbor,
    uredjaji: { klasa: 'osnovna', vrste: ['frizider', 'rerna', 'ploca', 'napa', 'masina'], uCijeni: false },
    nacin: 'ladice',
    polazna: null,
  })
  return 'kuhinja' in r ? r.kuhinja : null
}
const crtaj = () => {
  const [w, h] = [crtez.clientWidth, crtez.clientHeight]
  const k = naZid(duzina)
  if (!k || !w) return
  // razmjera se ne mijenja dok se zid produžava, pa ručka ostaje pod prstom
  mjerilo = Math.min((w - 30) / (NAJVISE / 100), (h - 50) / VISINA)
  const c = crtajZid(k, 0, { w: (duzina / 100) * mjerilo + 4, h, lijevo: true })
  ucrtaj(crtez, w, h, c.svg)
  const kraj = c.X + (duzina / 100) * c.m
  // linija na crtežu, mjereno od vrha okvira
  const kota = okvirZida.offsetHeight - h + c.Y - VISINA * c.m - 10
  rucka.style.transform = `translate(${kraj}px,${kota}px) translate(-50%,-50%)`
  mjera.style.transform = `translate(${(c.X + kraj) / 2}px,${kota}px) translate(-50%,-50%)`
  mjera.textContent = b.metar(duzina)
  rucka.setAttribute('aria-valuenow', String(duzina))
  rucka.setAttribute('aria-valuetext', b.metar(duzina))
  const donji = k.nizovi[0]?.donji ?? []
  const popuna = donji.reduce((s, e) => s + (e.vrsta === 'popuna' ? e.sirina : 0), 0)
  nadji('[data-elemenata]').textContent = String(donji.filter((e) => e.vrsta !== 'popuna').length)
  nadji('[data-popuna]').textContent = popuna ? `${popuna} cm` : T.bezPopune
  nadji('[data-cijena]').textContent = b.raspon(cijena(k))
  const zapis = `#k=${zapisi(k)}`
  nadji<HTMLAnchorElement>('[data-sa-zidom]').href = put(j, 'napravite') + zapis
  nadji<HTMLAnchorElement>('[data-u-korake]').href = put(j, 'koraci') + zapis
}
const stavi = (cm: number) => {
  const novo = Math.round(Math.min(NAJVISE, Math.max(NAJMANJE, cm)))
  if (novo === duzina) return
  duzina = novo
  crtaj()
}
let odakle = duzina
povuci(rucka, {
  pocni: () => {
    odakle = duzina
    rucka.focus()
    return true
  },
  pomjeri: (dx) => stavi(Math.round((odakle + (dx / mjerilo) * 100) / 5) * 5),
  kraj: (_, otkazano) => otkazano && stavi(odakle),
})
rucka.addEventListener('keydown', (e) => {
  const d = e.key === 'Home' ? -NAJVISE : e.key === 'End' ? NAJVISE : korakTipke(e)
  if (!d) return
  e.preventDefault()
  stavi(duzina + d)
})
new ResizeObserver(crtaj).observe(crtez)

// ---------- „Želim kuhinju koja je…“ ----------
type Odgovor = { ton: string; ko: string; id: string; ime: string; podaci: string; zasto: string }
const predlog = nadji('.predlog')
const odgovori = JSON.parse(predlog.dataset.odgovori ?? '[]') as Odgovor[]
const [ton, ko] = [nadji<HTMLSelectElement>('#ton'), nadji<HTMLSelectElement>('#ko')]
const predlozi = () => {
  const o = odgovori.find((x) => x.ton === ton.value && x.ko === ko.value)
  if (!o) return
  nadji<HTMLImageElement>('img', predlog).src = `/slike/cijela/${o.id}.webp`
  nadji('[data-ime]', predlog).textContent = o.ime
  nadji('[data-podaci]', predlog).textContent = o.podaci
  nadji('[data-zasto]', predlog).textContent = o.zasto
  nadji<HTMLAnchorElement>('a', predlog).href = `${put(j, 'napravite')}?od=${o.id}`
}
ton.addEventListener('change', predlozi)
ko.addEventListener('change', predlozi)
// pregledač poslije povratka vrati izbor u poljima, pa i prijedlog mora da ga prati
predlozi()

// ---------- budžet uz šest kuhinja; isti iznos čeka i u konfiguratoru ----------
const poljeBudzeta = nadji<HTMLInputElement>('[data-budzet]')
const uporedi = (m: number | null) => {
  let staje = 0
  for (const x of svi('.sest li')) {
    const [od, doo] = [Number(x.dataset.od), Number(x.dataset.do)]
    const e = nadji('[data-u-budzetu]', x)
    e.hidden = m === null
    x.toggleAttribute('data-preko', m !== null && od > m)
    if (m === null) continue
    if (doo <= m) staje++
    e.textContent = doo <= m ? T.staje : od <= m ? T.naGranici : popuni(T.preko, { x: b.evra(od - m) })
  }
  poljeBudzeta.value = m === null ? '' : b.broj(m)
  return staje
}
uporedi(procitajBudzet())
poljeBudzeta.addEventListener('change', () => {
  const x = uEvre(poljeBudzeta.value)
  const m = x >= NAJMANJI && x < 1e6 ? Math.round(x) : null
  upisiBudzet(m)
  const n = uporedi(m)
  nadji('[data-budzet-glas]').textContent = m === null ? '' : popuni(T.stajeIh, { n })
})
