// Jedna ogledna kuhinja: dan, prije i poslije, i crteži svih zidova.
import { kuhinje } from '../firma/kuhinje/index.ts'
import type { Mjesto } from '../kuhinja/model.ts'
import { crtajTlocrt } from '../nacrt/tlocrt.ts'
import { crtajZid } from '../nacrt/zid.ts'
import { brojevi } from '../tekst/brojevi.ts'
import type { Jezik } from '../tekst/index.ts'
import { nadji, svi, ucrtaj } from './dom.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const { metar } = brojevi(j)
const k = kuhinje.find((x) => x.id === nadji('[data-kuhinja]').dataset.kuhinja)?.kuhinja

const dan = nadji<HTMLInputElement>('[data-dan]')
const okvir = nadji('[data-dan-okvir]')
const osvijetli = () => {
  const v = Number(dan.value) / 100
  const h = 7 + v * 14
  const sat = `${Math.floor(h)}:${h % 1 >= 0.5 ? '30' : '00'}`
  okvir.style.setProperty('--vece', String(v * v * (3 - 2 * v)))
  dan.setAttribute('aria-valuetext', sat)
  nadji('[data-sat]').textContent = sat
}
dan.addEventListener('input', osvijetli)
osvijetli()

const prije = nadji<HTMLInputElement>('[data-prije]')
const podijeli = () => nadji('[data-pp]').style.setProperty('--p', String(Number(prije.value) / 100))
prije.addEventListener('input', podijeli)
podijeli()

if (k) {
  const plan = nadji<SVGSVGElement>('[data-plan]')
  const crtaj = () => {
    for (const s of svi<SVGSVGElement>('[data-niz]')) {
      const [w, h, n] = [s.clientWidth, s.clientHeight, s.dataset.niz ?? '0']
      const mjesto = (n === 'ostrvo' ? n : Number(n)) as Mjesto
      if (w) ucrtaj(s, w, h, crtajZid(k, mjesto, { w, h, kote: true, metar, lijevo: true }).svg)
    }
    const [w, h] = [plan.clientWidth, plan.clientHeight]
    if (w) ucrtaj(plan, w, h, crtajTlocrt(k.prostor, k.otvori, k, { w, h, metar }).svg)
  }
  new ResizeObserver(crtaj).observe(nadji('[data-crtezi]'))
}
