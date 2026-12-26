// Slike kuhinja iz istog 3D-a: jedna skrivena scena snimi sve što treba, pa se ugasi.
import type { Kuhinja } from '../kuhinja/model.ts'
import type { Slika } from './scena.ts'

export type Snimak = { kuhinja: Kuhinja; slika?: Slika; gotovo(adresa: string): void }

/** Kad grafičkoj ponestane memorije, slika ispadne jednobojna bez ijedne greške; takva se ne smije pokazati. */
async function imaSadrzaj(adresa: string): Promise<boolean> {
  const slika = new Image()
  slika.src = adresa
  await slika.decode()
  const malo = document.createElement('canvas')
  malo.width = 32
  malo.height = 18
  const c = malo.getContext('2d')
  if (!c) return true
  c.drawImage(slika, 0, 0, 32, 18)
  const p = c.getImageData(0, 0, 32, 18).data
  let [min, max] = [255, 0]
  for (let i = 0; i < p.length; i += 4) {
    const s = ((p[i] ?? 0) + (p[i + 1] ?? 0) + (p[i + 2] ?? 0)) / 3
    min = Math.min(min, s)
    max = Math.max(max, s)
  }
  return max - min > 24
}

/** Vraća koliko je slika uspjelo; broj manji od traženog znači da je 3D stao. */
async function krug(okvir: HTMLElement, snimci: Snimak[], vazi: () => boolean): Promise<number> {
  const { napraviScenu } = await import('./scena.ts')
  const platno = document.createElement('canvas')
  okvir.replaceChildren(platno)
  let gotovih = 0
  let prekinuto = false
  try {
    const prvi = snimci[0] as Snimak
    const S = await napraviScenu(platno, prvi.kuhinja, {
      mirno: true,
      samoSlike: true,
      prekid: () => {
        prekinuto = true
      },
    })
    try {
      let sada = prvi.kuhinja
      for (const x of snimci) {
        if (!vazi()) break
        if (x.kuhinja !== sada) await S.postavi(x.kuhinja)
        sada = x.kuhinja
        const adresa = S.slikaj({ w: 1280, h: 720, ...x.slika })
        const dobra = await imaSadrzaj(adresa)
        if (prekinuto || !dobra) {
          console.warn(prekinuto ? 'Slika: 3D je prekinut' : 'Slika: prazna')
          break
        }
        x.gotovo(adresa)
        gotovih++
      }
    } finally {
      S.kraj()
    }
  } catch (e) {
    console.warn(e)
  } finally {
    platno.remove()
  }
  return gotovih
}

/** Vraća false kad uređaj nema 3D ili ni drugi pokušaj ne uspije; već gotove slike ostaju. */
export async function snimi(okvir: HTMLElement, snimci: Snimak[], vazi = () => true): Promise<boolean> {
  const { ima3d } = await import('./scena.ts')
  let ostalo = snimci
  for (let pokusaj = 0; pokusaj < 2 && ostalo.length; pokusaj++) {
    if (pokusaj) await new Promise((r) => setTimeout(r, 800))
    if (!vazi()) return true
    if (!ima3d()) return false
    ostalo = ostalo.slice(await krug(okvir, ostalo, vazi))
  }
  return !ostalo.length || !vazi()
}
