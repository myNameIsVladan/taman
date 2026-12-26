// Moja kuhinja: sve na strani se računa iz jednog zapisa, a slike pravi isti 3D kao u konfiguratoru.
import qrcode from 'qrcode-generator'
import { snimi } from '../3d/snimi.ts'
import { Istorija } from '../kuhinja/istorija.ts'
import { SLIKA } from '../nacrt/listovi.ts'
import { imeIzbora, sadrzaj } from '../nacrt/sadrzaj.ts'
import { crtajTlocrt } from '../nacrt/tlocrt.ts'
import { crtajZid } from '../nacrt/zid.ts'
import { javi } from '../ponasanje/javi.ts'
import { ostava } from '../ponasanje/ostava.ts'
import { oznaci, radioTipke } from '../ponasanje/radio.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni, recenice } from '../tekst/recenice.ts'
import { el, nadji, svi, tabela, ucrtaj } from './dom.ts'
import { dugmeZaPdf, ispisiListove } from './papir.ts'
import { adresa, izLinka, kopiraj, ogledna } from './ulaz.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const t = tekst(j)
const T = t.moja
const b = brojevi(j)
const r = recenice(j)

const spremiste = ostava()
const link = izLinka(j)
const sacuvana = link ? null : Istorija.sacuvana(spremiste)
const I = new Istorija(link?.k ?? sacuvana ?? ogledna, spremiste)
nadji('[data-ogledna]').hidden = !!(link?.k || sacuvana)
if (link?.poruka) javi(link.poruka)

// ---------- tekst, cijena i linkovi ----------
const parovi = (d: [string, string][]) => d.map(([a, v]) => el('div', {}, el('dt', {}, a), el('dd', {}, v)))
const veza = nadji<HTMLInputElement>('#veza')
function osvjezi() {
  const k = I.sada
  const s = sadrzaj(k, j)
  nadji('[data-ime]').textContent = nadji('[data-u-ime]').textContent = s.ime
  nadji('[data-cijena]').textContent = nadji('[data-u-cijena]').textContent = s.raspon
  nadji('[data-u-ploca]').textContent = imeIzbora(j, 'ploca', k.izbor.ploca)
  nadji('[data-izbor]').replaceChildren(...parovi(s.izbor))
  nadji('[data-stavke]').replaceChildren(...parovi(s.stavke))
  nadji('[data-spisak]').replaceChildren(
    ...s.spisak.map((x) => tabela(x.naslov, [t.konf.vrsta, t.konf.sirina, t.konf.komada], x.redovi)),
  )
  nadji<HTMLInputElement>('[data-sa-uredjajima]').checked = k.uredjaji.uCijeni
  nadji('[data-klasa]').textContent = s.uredjaji[0]
  nadji('[data-uredjaji]').textContent = s.uredjaji[1]
  for (const a of svi<HTMLAnchorElement>('[data-na]'))
    a.href = adresa(j, a.dataset.na ?? '', k) + (a.dataset.za ? `&za=${a.dataset.za}` : '')
  history.replaceState(null, '', adresa(j, 'moja-kuhinja', k))
  veza.value = new URL(adresa(j, 'napravite', k), location.origin).href
  const q = qrcode(0, 'L')
  q.addData(veza.value)
  q.make()
  nadji('#qr').innerHTML = q.createSvgTag({ cellSize: 1, margin: 4, scalable: true })
}
nadji('[data-sa-uredjajima]').addEventListener('change', (e) => {
  const k = I.sada
  I.promijeni({ ...k, uredjaji: { ...k.uredjaji, uCijeni: (e.target as HTMLInputElement).checked } })
  osvjezi()
})
nadji('[data-kopiraj]').addEventListener('click', () =>
  kopiraj(
    veza.value,
    () => javi(T.kopirano),
    () => {
      veza.focus()
      veza.select()
      javi(T.oznaceno)
    },
  ),
)

// ---------- nacrt svakog zida i tlocrt ----------
const NS = 'http://www.w3.org/2000/svg'
const okvirCrteza = nadji('[data-crtezi]')
const crtez = (naslov: string, klasa: string) => {
  const s = document.createElementNS(NS, 'svg')
  s.setAttribute('role', 'img')
  s.setAttribute('aria-label', naslov)
  const f = el('figure', { class: klasa }, el('figcaption', {}, naslov))
  f.append(s)
  okvirCrteza.append(f)
  return s
}
const zidovi = sadrzaj(I.sada, j).nizovi.map((n) => ({
  ...n,
  svg: crtez(n.naslov, n.mjesto === 'ostrvo' ? 'mo-zid mo-ostrvo' : 'mo-zid'),
}))
const plan = crtez(t.nac.tlocrt, 'mo-plan')
function crtezi() {
  for (const { mjesto, svg } of zidovi) {
    const [w, h] = [svg.clientWidth, svg.clientHeight]
    if (w) ucrtaj(svg, w, h, crtajZid(I.sada, mjesto, { w, h, kote: true, metar: b.metar, lijevo: true }).svg)
  }
  const [w, h] = [plan.clientWidth, plan.clientHeight]
  if (w) ucrtaj(plan, w, h, crtajTlocrt(I.sada.prostor, I.sada.otvori, I.sada, { w, h, metar: b.metar }).svg)
}

// ---------- slike ----------
let jutro: string | null = null
const naSliku = (koja: string) => (a: string) => {
  const i = nadji<HTMLImageElement>(`[${koja}]`)
  i.src = a
  i.parentElement?.classList.remove('ceka')
}
let imaSliku = () => {}
/** PDF čeka samo jutarnju sliku. */
const prva = new Promise<void>((ok) => {
  imaSliku = ok
})
osvjezi()
new ResizeObserver(crtezi).observe(okvirCrteza)
snimi(nadji('[data-scena]'), [
  {
    kuhinja: I.sada,
    slika: { ...SLIKA, noc: 0 },
    gotovo(a) {
      jutro = a
      naSliku('data-jutro')(a)
      imaSliku()
    },
  },
  { kuhinja: I.sada, slika: { ...SLIKA, noc: 1 }, gotovo: naSliku('data-vece') },
]).then((da) => {
  imaSliku()
  if (da) return
  // ako je jutro stiglo prije prekida, ono ostaje
  nadji('[data-vece]').parentElement?.remove()
  if (!jutro) {
    nadji('[data-slike]').hidden = true
    nadji('[data-bez3d]').hidden = false
  }
})
dugmeZaPdf(nadji('[data-pdf]'), nadji('[data-pdf-stanje]'), j, async () => {
  await prva
  const okvir = nadji('[data-listovi]')
  ispisiListove(okvir, I.sada, j, jutro)
  return { kuhinja: I.sada, okvir }
})

// ---------- primjer upita ----------
{
  const okvir = nadji('[data-termini]')
  const dani = T.dani.split('|')
  const d = new Date()
  d.setDate(d.getDate() + 2)
  const sati = [9, 12, 16, 10]
  while (okvir.children.length < sati.length) {
    if (d.getDay()) {
      const dan = dani[d.getDay()] ?? ''
      const kad = popuni(T.dan, { d: d.getDate(), m: d.getMonth() + 1, h: sati[okvir.children.length] ?? 9 })
      const c = el(
        'button',
        { type: 'button', role: 'radio', 'data-v': `${dan}, ${kad}` },
        el('b', {}, dan),
        el('span', {}, kad),
      )
      c.addEventListener('click', () => izaberi(c.dataset.v ?? ''))
      okvir.append(c)
    }
    d.setDate(d.getDate() + 1)
  }
  const izaberi = (v: string) => {
    oznaci(okvir, (x) => x.dataset.v === v)
    nadji('[data-u-termin]').textContent = r.malo(v)
  }
  izaberi((okvir.children[1] as HTMLElement).dataset.v ?? '')
  radioTipke(okvir)
  nadji('[data-posalji]').addEventListener('click', () => {
    const p = nadji('[data-poslato]')
    p.hidden = false
    p.focus()
  })
}
// drugi link zalijepljen u adresu dok je strana otvorena
addEventListener('hashchange', () => location.reload())
