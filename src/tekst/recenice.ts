// Rečenice iz oznaka koje vraća logika: upozorenja, ispravke, razlozi i ono što je pomjereno (FR-036, FR-043, NFR-008).

import { oprema } from '../firma/uredjaji.ts'
import type { Izmjena } from '../kuhinja/ispravke.ts'
import { type Kuhinja, type Mjesto, polozaji, type VrstaDonjeg, type VrstaGornjeg } from '../kuhinja/model.ts'
import type { Gdje, Upozorenje } from '../kuhinja/pravila.ts'
import type { Promjena, Razlog } from '../kuhinja/raspored/oblici.ts'
import type { Red } from '../kuhinja/spisak.ts'
import { brojevi, uzBroj } from './brojevi.ts'
import { type Jezik, tekst } from './index.ts'

export const popuni = (s: string, u: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (c, k: string) => String(u[k] ?? c))
const malo = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export function recenice(j: Jezik) {
  const t = tekst(j)
  const b = brojevi(j)
  const element = (v: VrstaDonjeg | VrstaGornjeg) => t.elementi[v]
  const mjesto = (m: Mjesto) => t.mjesta[m === 'ostrvo' ? 'ostrvo' : (`z${m}` as 'z0')]
  const uredjaj = (id: string) => oprema.uredjaji.find((u) => u.id === id)?.ime[j] ?? id
  const vrstaNa = (k: Kuhinja, g: Gdje | undefined) => {
    const n = k.nizovi.find((x) => x.mjesto === g?.mjesto)
    const e = g?.gore ? n?.gornji[g.i] : n?.donji[g?.i ?? 0]
    return e ? element(e.vrsta) : ''
  }
  return {
    element,
    mjesto,
    uredjaj,
    malo,
    upozorenje(k: Kuhinja, u: Upozorenje) {
      const [a, c] = u.elementi
      return popuni(t.pravila[u.pravilo], {
        a: vrstaNa(k, a),
        b: malo(vrstaNa(k, c)),
        ima: Math.round(u.ima ?? 0),
        treba: u.treba ?? 0,
      })
    },
    uputstvo: (u: Upozorenje) => t.uputstva[u.pravilo],
    izmjena(x: Izmjena) {
      const s = t.izmjene[x.kod]
      if (x.kod === 'pomjereno') return popuni(s, { sta: malo(element(x.vrsta)), cm: Math.abs(x.cm) })
      if (x.kod === 'sirina') return popuni(s, { sta: malo(element(x.vrsta)), sa: x.sa, na: x.na })
      if (x.kod === 'ostrvo') return popuni(s, { cm: Math.abs(x.cm) })
      return s
    },
    promjena(x: Promjena) {
      const p = t.promjene
      if (x.kod === 'izostavljeno') return popuni(p.izostavljeno, { sta: uredjaj(x.uredjaj) })
      if (x.kod === 'voda') return x.cm ? popuni(p.voda, { cm: x.cm }) : p['voda-drugi']
      if (x.kod === 'zaobidjeno')
        return popuni(x.otvor === 'vrata' ? p['oko-vrata'] : p['oko-prozora'], { cm: Math.round(x.cm) })
      return p[x.kod]
    },
    razlog(r: Razlog, saNajblizim = false) {
      const s = popuni(t.razlozi[r.kod], { treba: b.metar(r.treba ?? 0), ima: b.metar(r.ima ?? 0) })
      return saNajblizim && r.najblizi
        ? `${s} ${popuni(t.razlozi.najblizi, { oblik: malo2(t.oblici[r.najblizi]) })}`
        : s
    },
    /** „12 tanjira, 6 činija i 3 šerpe“ */
    staje(sta: Partial<Record<'tanjiri' | 'cinije' | 'serpe' | 'pribor', number>>) {
      const d = (['tanjiri', 'cinije', 'serpe', 'pribor'] as const).flatMap((v) => {
        const n = sta[v]
        return n ? [`${n} ${uzBroj(j, n, t.sadrzaj[v])}`] : []
      })
      if (!d.length) return ''
      const z = d.pop() as string
      return popuni(t.sadrzaj.staje, { sta: d.length ? `${d.join(', ')} ${t.sadrzaj.i} ${z}` : z })
    },
    red: (r: Red) => `${element(r.vrsta)}, ${r.dubina ? `${r.sirina} × ${r.dubina}` : r.sirina} cm`,
  }
}
/** Oznake L i U ostaju velike. */
const malo2 = (s: string) => (s.length === 1 ? s : malo(s))

/** Redni broj i širina elemenata jednog niza, slijeva za onoga ko stoji ispred njega. */
export const slijeva = (k: Kuhinja, m: Mjesto) => {
  const n = k.nizovi.find((x) => x.mjesto === m)
  if (!n) return []
  const e = polozaji(n, n.donji)
  return m === 0 || m === 1 ? e : e.reverse()
}
