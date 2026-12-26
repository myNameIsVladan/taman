// Savjetnik u konfiguratoru: razgovor, prijedlozi i „Primijenite“. Cijenu i kuhinju daje server iz istog koda.

import { cijena, na50 } from '../kuhinja/cijena.ts'
import { procitaj, zapisi } from '../kuhinja/link.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { razlikeDvije } from '../nacrt/sadrzaj.ts'
import { brojevi, uzBroj } from '../tekst/brojevi.ts'
import { type Jezik, put, tekst } from '../tekst/index.ts'
import { popuni } from '../tekst/recenice.ts'
import { kada, stanjeAi } from './ai.ts'
import { el, nadji, svi, ugaseno, ugasi } from './dom.ts'

type Odgovor = {
  tekst?: string
  prijedlozi?: { naziv: string; razlog: string; zapis: string; cijena: [number, number] }[]
  preostalo?: number
  greska?: string
  kada?: string
}

export function savjetnik(j: Jezik, sada: () => Kuhinja, primijeni: (k: Kuhinja) => void) {
  const T = tekst(j).sav
  const b = brojevi(j)
  const panel = nadji('#savjet')
  const poruke = nadji('[data-poruke]', panel)
  const polje = nadji<HTMLInputElement>('#poruka', panel)
  const dugme = nadji('form .dug', panel)
  const otvara = nadji('[data-savjet]')
  const razgovor: { ko: 'kupac' | 'savjetnik'; tekst: string }[] = []
  let ucitano = false
  let radi = false
  let moze = true

  const dodaj = (e: HTMLElement) => {
    poruke.append(e)
    // duži odgovor se čita od početka
    poruke.scrollTo({ top: e.offsetTop - poruke.offsetTop - 12 })
    return e
  }
  const odgovor = (...d: (Node | string)[]) => dodaj(el('div', { class: 'odg' }, ...d))
  const ostalo = (n: number) => {
    nadji('[data-s-ostalo]', panel).textContent = popuni(T.ostalo, { n, rijec: uzBroj(j, n, T.rijec) })
  }
  /** Kad AI ne može, ostaje put bez njega (FR-094). */
  const stani = (s: string) => {
    moze = false
    ugasi(dugme, true)
    polje.disabled = true
    for (const p of svi('[data-primjer]', panel)) p.hidden = true
    odgovor(el('p', {}, s), el('a', { class: 'veza', href: `${put(j, 'koraci')}#k=${zapisi(sada())}` }, T.koraci))
  }

  function prijedlog(p: NonNullable<Odgovor['prijedlozi']>[number]): HTMLElement | null {
    const r = procitaj(p.zapis)
    if (!('kuhinja' in r)) return null
    const k = r.kuhinja
    const stara = sada()
    const d = na50(cijena(k).ukupno - cijena(stara).ukupno)
    const primijeniDugme = el('button', { type: 'button', class: 'dug' }, T.primijenite)
    primijeniDugme.addEventListener('click', () => {
      for (const x of svi('[data-primijenjeno]', panel)) {
        x.removeAttribute('data-primijenjeno')
        x.textContent = T.primijenite
      }
      primijeniDugme.dataset.primijenjeno = ''
      primijeniDugme.textContent = T.primijenjeno
      primijeni(k)
      if (matchMedia('(max-width: 860px)').matches) zatvori()
    })
    const razlike = razlikeDvije(stara, k, j)
    const promjene = el('details', {}, el('summary', {}, T.promjene))
    promjene.append(
      el('dl', {}, ...razlike.map(([ime, a, c]) => el('div', {}, el('dt', {}, ime), el('dd', {}, `${a} → ${c}`)))),
    )
    return el(
      'div',
      { class: 'prij' },
      el('b', {}, p.naziv),
      el('p', {}, p.razlog),
      el(
        'p',
        { class: 'c' },
        el('b', {}, b.raspon({ od: p.cijena[0], do: p.cijena[1] })),
        ` ${d ? b.razlika(d) : T.ista}`,
      ),
      promjene,
      primijeniDugme,
    )
  }

  async function posalji(tekst_: string) {
    const s = tekst_.trim()
    if (!s || radi || !moze) return
    radi = true
    ugasi(dugme, true)
    polje.value = ''
    dodaj(el('p', { class: 'mp' }, el('span', { class: 'skriv' }, `${T.vi}: `), s))
    const ceka = odgovor(el('p', { class: 'misli' }, T.misli))
    razgovor.push({ ko: 'kupac', tekst: s })
    let o: Odgovor = { greska: 'ai_nedostupan' }
    try {
      const r = await fetch('/api/savjetnik', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ poruke: razgovor.slice(-19), zapis: zapisi(sada()), jezik: j }),
        signal: AbortSignal.timeout(30_000),
      })
      o = await r.json()
    } catch {
      // poruka ispod kaže šta dalje
    }
    ceka.remove()
    radi = false
    ugasi(dugme, false)
    if (o.greska || !o.tekst) {
      razgovor.pop()
      if (o.greska === 'dnevni_limit') return stani(popuni(T.dosta, { kada: kada(j, o.kada) }))
      if (o.greska === 'mjesecni_limit') return stani(popuni(T.mjesec, { kada: kada(j, o.kada) }))
      odgovor(el('p', {}, o.greska === 'odbijeno' ? T.odbijeno : T.nedostupno))
      polje.value = s
      return
    }
    const p = (o.prijedlozi ?? []).flatMap((x) => prijedlog(x) ?? [])
    // da na „ista, ali povoljnija“ AI zna šta je već predložio
    razgovor.push({
      ko: 'savjetnik',
      tekst: [o.tekst, ...(o.prijedlozi ?? []).map((x) => `${x.naziv}. ${x.razlog}`)].join(' ').slice(0, 1000),
    })
    odgovor(el('p', {}, o.tekst), ...p)
    if (o.preostalo !== undefined) ostalo(o.preostalo)
  }

  nadji('form', panel).addEventListener('submit', (e) => {
    e.preventDefault()
    if (!ugaseno(dugme)) posalji(polje.value)
  })
  for (const p of svi('[data-primjer]', panel)) p.addEventListener('click', () => posalji(p.textContent ?? ''))

  async function otvori() {
    panel.hidden = false
    otvara.setAttribute('aria-expanded', 'true')
    nadji('[data-s-zatvori]', panel).focus()
    if (ucitano) return
    ucitano = true
    const s = await stanjeAi()
    if (!s.ukljuceno) return stani(T.iskljuceno)
    if (s.mjesecni) return stani(popuni(T.mjesec, { kada: kada(j, s.kada) }))
    ostalo(s.poruke)
    if (!s.poruke) stani(popuni(T.dosta, { kada: kada(j, s.kada) }))
  }
  function zatvori() {
    panel.hidden = true
    otvara.setAttribute('aria-expanded', 'false')
    otvara.focus()
  }
  otvara.addEventListener('click', () => (panel.hidden ? otvori() : zatvori()))
  nadji('[data-s-zatvori]', panel).addEventListener('click', zatvori)
  return { otvoren: () => !panel.hidden, zatvori }
}
