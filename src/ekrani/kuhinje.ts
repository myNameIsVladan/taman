// Filteri na strani „Kuhinje“: nivo, oblik i najduži zid (FR-071).
import { brojevi, uzBroj } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni } from '../tekst/recenice.ts'
import { nadji, svi } from './dom.ts'

const j = (document.body.dataset.jezik ?? 'me') as Jezik
const T = tekst(j).kuh
const b = brojevi(j)
const klizac = nadji<HTMLInputElement>('[data-do]')
const stavke = svi('[data-stavka]')
const dugmad = svi('button[data-f]')
const izbor: Record<string, string> = { nivo: '', oblik: '' }

function filtriraj() {
  const najduzi = Number(klizac.value)
  let n = 0
  for (const e of stavke) {
    const da =
      (!izbor.nivo || e.dataset.nivo === izbor.nivo) &&
      (!izbor.oblik || e.dataset.oblik === izbor.oblik) &&
      Number(e.dataset.zid) <= najduzi
    e.hidden = !da
    if (da) n++
  }
  for (const d of dugmad) d.setAttribute('aria-pressed', String(izbor[d.dataset.f ?? ''] === d.dataset.w))
  nadji('[data-broj]').textContent = popuni(T.broj, { n, rijec: uzBroj(j, n, T.rijec) })
  nadji('[data-duzina]').textContent = b.metar(najduzi)
  klizac.setAttribute('aria-valuetext', b.metar(najduzi))
  nadji('[data-prazno]').hidden = n > 0
}
for (const d of dugmad)
  d.addEventListener('click', () => {
    izbor[d.dataset.f ?? ''] = d.dataset.w ?? ''
    filtriraj()
  })
klizac.addEventListener('input', filtriraj)
nadji('[data-sve]').addEventListener('click', () => {
  Object.assign(izbor, { nivo: '', oblik: '' })
  klizac.value = klizac.max
  filtriraj()
  // dugme je nestalo, pa fokus ide na prvi filter
  dugmad[0]?.focus()
})
// pregledač vraća položaj klizača kad se kupac vrati na stranu
filtriraj()
