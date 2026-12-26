// Listovi nacrta kao SVG: isti se vide na strani „Nacrt“, štampaju i pretvaraju u PDF, pa se ne mogu razići (SC-004).
import { PerspectiveCamera, Vector3 } from 'three'
import { pogledi } from '../3d/kamera.ts'
import { DUB, OSTRVO_IZA, okviri, PLOCA_V, uSobu, vrhKuhinje } from '../3d/prostor.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { spisak } from '../kuhinja/spisak.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni } from '../tekst/recenice.ts'
import { crtajDetalj } from './detalj.ts'
import { izracunaj } from './izrada.ts'
import { DNO, desno, LIST_H, LIST_W, type List, lijevo, RUB, SIRINA, saZaglavljem, u, VRH } from './list.ts'
import { type Red, sadrzaj } from './sadrzaj.ts'
import { linija, natpis, oznaka } from './svg.ts'
import { crtajTlocrt } from './tlocrt.ts'
import { crtajZid } from './zid.ts'

/** Odnos strana slike koja ide na prva dva lista. */
export const SLIKA = { w: 1600, h: 900 }

type Ulaz = { j: Jezik; datum: string /** JPEG kao data: adresa; bez 3D-a je nema. */; slika: string | null }

const slika = (href: string, x: number, y: number, w: number) =>
  oznaka('image', { href, x, y, width: w, height: (w * SLIKA.h) / SLIKA.w })

/** Kote preko slike: dužina svakog niza i visina, na mjestima gdje ih kamera zaista vidi. */
export function koteNaSlici(k: Kuhinja, w: number, metar: (cm: number) => string): string {
  const h = (w * SLIKA.h) / SLIKA.w
  const O = okviri(k)
  const m = pogledi(k, O, SLIKA.w / SLIKA.h).cijela
  const K = new PerspectiveCamera(m.fov, SLIKA.w / SLIKA.h, 0.05, 60)
  K.position.copy(m.p)
  K.lookAt(m.c)
  K.updateMatrixWorld()
  const vrh = vrhKuhinje(k.prostor.visina)
  let linije = ''
  let brojke = ''
  const kota = (a: [number, number, number], b: [number, number, number], s: string) => {
    const t: ([number, number] | null)[] = []
    for (let i = 0; i <= 60; i++) {
      const v = new Vector3(...a).lerp(new Vector3(...b), i / 60).project(K)
      const vidi = v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98
      t.push(vidi ? [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h] : null)
    }
    const p = t.find(Boolean)
    const q = t.findLast(Boolean)
    if (!p || !q || Math.hypot(p[0] - q[0], p[1] - q[1]) < 24) return
    linije += linija(p[0], p[1], q[0], q[1], 'kota')
    const d = Math.hypot(q[0] - p[0], q[1] - p[1])
    const [nx, ny] = [(-(q[1] - p[1]) / d) * 7, ((q[0] - p[0]) / d) * 7]
    // kraj koji izlazi iz slike nema završnu crticu
    for (const [e, vidi] of [
      [p, t[0]],
      [q, t[60]],
    ] as const)
      if (vidi) linije += linija(e[0] - nx, e[1] - ny, e[0] + nx, e[1] + ny, 'kota')
    const sir = s.length * 8.4 + 14
    const [x, y] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    brojke += oznaka('rect', { x: x - sir / 2, y: y - 12, width: sir, height: 24, class: 'oznaka' })
    brojke += natpis(x, y + 6, s, 'na-oznaci')
  }
  for (const o of O) {
    const [y, v] = o.ostrvo ? [PLOCA_V, -OSTRVO_IZA] : [vrh + 0.1, DUB / 2]
    kota(uSobu(o, 0, y, v), uSobu(o, o.duzina, y, v), metar(o.niz.duzina))
  }
  const glavni = O.find((o) => o.niz.mjesto === 0) ?? O[0]
  if (glavni) {
    const kraj = O.some((o) => o.niz.mjesto === 1) ? 0.02 : glavni.duzina - 0.02
    kota(uSobu(glavni, kraj, 0, DUB + 0.02), uSobu(glavni, kraj, vrh, DUB + 0.02), metar(Math.round(vrh * 100)))
  }
  return linije + brojke
}

export function listovi(k: Kuhinja, o: Ulaz): List[] {
  const t = tekst(o.j)
  const N = t.nac
  const b = brojevi(o.j)
  const s = sadrzaj(k, o.j)
  const r: { naslov: string; svg: string }[] = []
  const red = (x: number, y: number, w: number, [ime, v]: Red, jako = false) =>
    linija(x, y - 18, x + w, y - 18, 'crta') +
    natpis(x, y, ime, jako ? 'jako' : 'tiho', lijevo) +
    natpis(x + w, y, v, 'jako', desno)

  // 1: slika i cijena; bez 3D-a glavni zid
  const glavni = k.nizovi[0]?.mjesto ?? 0
  r.push({
    naslov: N.naslov,
    svg:
      (o.slika
        ? slika(o.slika, RUB, VRH, SIRINA)
        : u(RUB, VRH + 10, crtajZid(k, glavni, { w: SIRINA, h: 590, kote: true, metar: b.metar }).svg)) +
      natpis(RUB, 768, s.ime, 'veliko', lijevo) +
      natpis(LIST_W - RUB, 768, s.raspon, 'veliko', desno) +
      natpis(RUB, DNO, popuni(N.datum, { datum: o.datum }), 'tiho', lijevo) +
      natpis(LIST_W - RUB, DNO, s.uCijeni, 'tiho', desno),
  })

  // 2: slika sa mjerama, tlocrt i prostor
  const sw = 712
  const sh = (sw * SLIKA.h) / SLIKA.w
  const px = RUB + sw + 44
  const pw = LIST_W - RUB - px
  r.push({
    naslov: N.mjere,
    svg:
      (o.slika
        ? slika(o.slika, RUB, VRH, sw) + u(RUB, VRH, koteNaSlici(k, sw, b.metar))
        : u(RUB, VRH, crtajZid(k, glavni, { w: sw, h: sh, kote: true, metar: b.metar }).svg)) +
      natpis(RUB, VRH + sh + 46, N.prostor, 'naslov', lijevo) +
      s.prostor.map((x, i) => red(RUB, VRH + sh + 82 + i * 29, sw, x)).join('') +
      natpis(px, VRH + 18, N.tlocrt, 'naslov', lijevo) +
      u(
        px,
        VRH + 30,
        crtajTlocrt(k.prostor, k.otvori, k, { w: pw, h: 560, metar: b.metar, voda: k.voda, struja: k.struja }).svg,
      ) +
      oznaka('circle', { cx: px + 8, cy: 724, r: 6, class: 'znak-voda' }) +
      natpis(px + 24, 730, t.moja.voda, 'tiho', lijevo) +
      oznaka('circle', { cx: px + 108, cy: 724, r: 6, class: 'znak-struja' }) +
      natpis(px + 124, 730, t.moja.struja, 'tiho', lijevo) +
      natpis(RUB, DNO, N.napomena, 'tiho', lijevo),
  })

  // po jedan list za svaki zid: oznake, sve širine i visine, i kako se šta otvara
  const X = izracunaj(k)
  const O = okviri(k)
  for (const n of s.nizovi) {
    const okv = O.find((q) => q.niz.mjesto === n.mjesto)
    if (okv)
      r.push({
        naslov: n.naslov,
        svg:
          u(RUB, VRH - 4, crtajDetalj(k, okv, X, { w: SIRINA, h: 660, mm: false })) +
          natpis(RUB, DNO, `${N.cm} ${N.napomena}`, 'tiho', lijevo),
      })
  }

  // posljednji: spisak u stupcima, pa izbor i cijena; kad ne stane, dodaje se list
  const SW = (SIRINA - 56) / 2
  const stupci: string[] = ['']
  let y = VRH + 18
  const novi = () => {
    stupci.push('')
    y = VRH + 18
  }
  const stavi = (x: string, visina: number) => {
    stupci[stupci.length - 1] += x
    y += visina
  }
  const V = 25
  const OZN = 236
  const treba = (visina: number) => {
    if (y + visina > DNO - 30) novi()
  }
  const zaRed = (niz: number, i: number) => {
    const q = spisak(k).filter((e) => e.mjesto === k.nizovi[niz]?.mjesto)[i]
    const o = X.pozicije
      .filter((p) => p.mjesto === q?.mjesto && p.gore === q.gore && p.vrsta === q.vrsta && p.sirina === q.sirina * 10)
      .map((p) => p.oznaka)
    return o.length > 5 ? `${o.slice(0, 4).join(', ')} +${o.length - 4}` : o.join(', ')
  }
  for (const [niz, z] of s.spisak.entries()) {
    treba(34 + 3 * V)
    const glava = (naslov: string) => {
      stavi(natpis(0, y, naslov, 'naslov', lijevo), 32)
      stavi(
        natpis(0, y, t.konf.vrsta, 'tiho', lijevo) +
          natpis(OZN, y, N.oznaka, 'tiho', lijevo) +
          natpis(SW - 90, y, t.konf.sirina, 'tiho', desno) +
          natpis(SW, y, t.konf.komada, 'tiho', desno),
        V,
      )
    }
    glava(z.naslov)
    for (const [i, [ime, sirina, komada]] of z.redovi.entries()) {
      if (y + V > DNO - 30) {
        novi()
        glava(z.naslov)
      }
      stavi(
        linija(0, y - 18, SW, y - 18, 'crta') +
          natpis(0, y, ime, 'obicno', lijevo) +
          natpis(SW - 90, y, sirina, 'jako', desno) +
          natpis(SW, y, komada, 'jako', desno) +
          natpis(OZN, y, zaRed(niz, i), 'tiho', lijevo),
        V,
      )
    }
    y += 20
  }
  novi()
  stavi(natpis(0, y, N.izbor, 'naslov', lijevo), 32)
  for (const x of s.izbor) stavi(red(0, y, SW, x), V)
  y += 20
  stavi(natpis(0, y, N.cijena, 'naslov', lijevo), 32)
  for (const x of [...s.stavke, s.uredjaji]) stavi(red(0, y, SW, x), V)
  stavi(red(0, y + 2, SW, [s.uCijeni, s.raspon], true), 40)
  stavi(natpis(0, y, N.okvirna, 'tiho', lijevo), V)
  for (let i = 0; i < stupci.length; i += 2)
    r.push({
      naslov: N.spisak,
      svg: u(RUB, 0, stupci[i] ?? '') + u(RUB + SW + 56, 0, stupci[i + 1] ?? ''),
    })

  return saZaglavljem(r, o.j)
}
export { LIST_H, LIST_W }
