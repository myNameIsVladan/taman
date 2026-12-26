// Poređenje dvije kuhinje iz linkova (#k= i #d=); bez druge se uzima ista kuhinja u drugoj boji.
import { snimi } from '../3d/snimi.ts'
import { cijena, na50 } from '../kuhinja/cijena.ts'
import { Istorija } from '../kuhinja/istorija.ts'
import { zapisi } from '../kuhinja/link.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { razlikeDvije, sadrzaj } from '../nacrt/sadrzaj.ts'
import { javi } from '../ponasanje/javi.ts'
import { ostava } from '../ponasanje/ostava.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni } from '../tekst/recenice.ts'
import { el, nadji, svi } from './dom.ts'
import { adresa, izLinka, ogledna } from './ulaz.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const T = tekst(j).upo
const b = brojevi(j)
const uDrugojBoji = (k: Kuhinja): Kuhinja => {
  const boja = k.izbor.boja === 'maslina' ? 'orah' : 'maslina'
  return { ...k, izbor: { ...k.izbor, boja, bojaGore: boja } }
}

const [prviLink, drugiLink] = [izLinka(j, 'k'), izLinka(j, 'd')]
const prva = prviLink?.k ?? (prviLink ? null : Istorija.sacuvana(ostava())) ?? ogledna
let druga = drugiLink?.k ?? uDrugojBoji(prva)
nadji('[data-primjer]').hidden = !!drugiLink?.k
const poruka = prviLink?.poruka || drugiLink?.poruka
if (poruka) javi(poruka)

let krug = 0
let red: Promise<unknown> = Promise.resolve()
function prikazi() {
  const ovaj = ++krug
  const obje = [prva, druga]
  const kartice = svi('[data-verzija]')
  obje.forEach((k, i) => {
    const a = kartice[i]
    if (!a) return
    const s = sadrzaj(k, j)
    nadji('[data-ime]', a).textContent = s.ime
    nadji('[data-cijena]', a).textContent = s.raspon
    nadji<HTMLAnchorElement>('a', a).href = adresa(j, 'napravite', k)
    nadji('img', a).setAttribute('alt', s.ime)
    nadji('figure', a).classList.add('ceka')
  })
  const redovi = razlikeDvije(prva, druga, j)
  nadji('[data-tabela]').replaceChildren(
    ...redovi.map(([ime, p, d]) => el('tr', {}, el('th', { scope: 'row' }, ime), el('td', {}, p), el('td', {}, d))),
  )
  nadji('.razl').hidden = !redovi.length
  nadji('[data-iste]').hidden = redovi.length > 0
  const d = na50(cijena(druga).ukupno - cijena(prva).ukupno)
  nadji('[data-razlika]').textContent = d
    ? popuni(d < 0 ? T.povoljnija : T.skuplja, { cijena: b.evra(Math.abs(d)) })
    : T.istaCijena
  history.replaceState(null, '', `${adresa(j, 'uporedi', prva)}&d=${zapisi(druga)}`)
  // jedna scena u isto vrijeme
  red = red.then(async () => {
    if (ovaj !== krug) return
    const da = await snimi(
      nadji('[data-scena]'),
      obje.map((kuhinja, i) => ({
        kuhinja,
        slika: { noc: 0 },
        gotovo(a) {
          const f = nadji<HTMLImageElement>('img', kartice[i])
          f.src = a
          f.parentElement?.classList.remove('ceka')
        },
      })),
      () => ovaj === krug,
    )
    if (da) return
    for (const f of svi('[data-verzija] figure.ceka')) f.hidden = true
    nadji('[data-bez3d]').hidden = false
  })
}
prikazi()

nadji<HTMLFormElement>('.up-f').addEventListener('submit', (e) => {
  e.preventDefault()
  const upis = nadji<HTMLInputElement>('#drugi')
  const greska = nadji('#drugi-g')
  const l = izLinka(j, 'k', upis.value.trim())
  if (!l?.k) {
    greska.textContent = l ? T.losa : T.nijeLink
    upis.setAttribute('aria-invalid', 'true')
    upis.focus()
    return
  }
  greska.textContent = ''
  upis.removeAttribute('aria-invalid')
  druga = l.k
  nadji('[data-primjer]').hidden = true
  if (l.poruka) javi(l.poruka)
  prikazi()
  nadji('h1').scrollIntoView({ block: 'start' })
})
// drugi link zalijepljen u adresu dok je strana otvorena
addEventListener('hashchange', () => location.reload())
