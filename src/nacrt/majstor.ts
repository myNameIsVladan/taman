// Nacrt za radionicu: tlocrt, zidovi sa frontovima i bez njih, presjek, elementi, ploča, krojna lista, frontovi i okov.
import { type Okvir, okviri } from '../3d/prostor.ts'
import { izrada as I } from '../firma/izrada.ts'
import { jeVisok, type Kuhinja } from '../kuhinja/model.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni, recenice } from '../tekst/recenice.ts'
import { crtajDetalj, crtajPresjek, lanac, ploceElementa, znakPrikljucka } from './detalj.ts'
import {
  type Dio,
  frontovi,
  type Izrada,
  izracunaj,
  krojna,
  type Materijal,
  type Okov,
  type Pozicija,
  sviOkovi,
} from './izrada.ts'
import {
  type Blok,
  DNO,
  desno,
  LIST_W,
  type List,
  lijevo,
  prelomi,
  RUB,
  type Sadrzina,
  SIRINA,
  saZaglavljem,
  tabele,
  u,
  VRH,
} from './list.ts'
import { imeIzbora, imeKuhinje } from './sadrzaj.ts'
import { linija, natpis, oznaka } from './svg.ts'
import { crtajTlocrt } from './tlocrt.ts'
import type { Mjerilo } from './zid.ts'

type Ulaz = { j: Jezik; datum: string }

export function listoviZaMajstora(k: Kuhinja, { j, datum }: Ulaz): List[] {
  const t = tekst(j)
  const M = t.izr
  const r = recenice(j)
  const x = izracunaj(k)
  const O = okviri(k)
  const l: Sadrzina[] = []
  const dno = (s: string) => natpis(RUB, DNO, s, 'tiho', lijevo)

  l.push(listTlocrta(k, j, x, O, datum))
  for (const o of O) {
    const zid = r.mjesto(o.niz.mjesto)
    l.push({
      naslov: popuni(M.saFrontovima, { zid }),
      svg:
        u(RUB, VRH - 4, crtajDetalj(k, o, x, { w: SIRINA, h: 660, mm: true })) + dno(`${M.mm} ${M.legendaOtvaranja}`),
    })
    l.push({
      naslov: popuni(M.bezFrontova, { zid }),
      svg:
        u(RUB, VRH - 4, crtajDetalj(k, o, x, { w: SIRINA, h: 660, mm: true, otvoren: true })) +
        dno(`${M.mm} ${M.legendaKorpusa}`),
    })
  }
  l.push(listPresjeka(k, j, x))
  l.push(...listoviElemenata(j, x))
  l.push(...listoviPloce(j, x))
  l.push(...listoviKrojne(k, j, x))
  l.push(...listoviOkova(k, j, x))
  return saZaglavljem(l, j)
}

function listTlocrta(k: Kuhinja, j: Jezik, x: Izrada, O: Okvir[], datum: string): Sadrzina {
  const t = tekst(j)
  const M = t.izr
  const r = recenice(j)
  const w = 640
  const h = 610
  const c = crtajTlocrt(k.prostor, k.otvori, k, {
    w,
    h,
    metar: (cm) => String(cm * 10),
  })
  const tx = (m: number) => c.X + m * 100 * c.m
  const ty = (m: number) => c.Y + m * 100 * c.m
  const ispis = (v: number) => Math.round(v * 1000)
  let s = c.svg
  for (const o of O) {
    const vodoravno = Math.abs(o.x[0]) > 0.5
    const na = (v: number) => (vodoravno ? tx(o.o[0] + o.x[0] * v) : ty(o.o[2] + o.x[2] * v))
    const od = (v: number) => (vodoravno ? ty(o.o[2] + o.n[2] * v) : tx(o.o[0] + o.n[0] * v))
    // viseći su isprekidani, iznad donjih
    for (const e of o.gornji)
      if (e.vrsta !== 'praznina')
        s += vodoravno
          ? linija(na(e.a), od(0.375), na(e.b), od(0.375), 'pokretna')
          : linija(od(0.375), na(e.a), od(0.375), na(e.b), 'pokretna')
    for (const p of x.pozicije) {
      if (p.mjesto !== o.niz.mjesto || p.gore) continue
      const [a, b] = [na((p.x0 + p.x1) / 2000), od(0.5)]
      if (((p.x1 - p.x0) / 10) * c.m > p.oznaka.length * 9)
        s += natpis(vodoravno ? a : b, (vodoravno ? b : a) + 5, p.oznaka, 'zn')
    }
    for (const q of x.prikljucci) {
      if (q.mjesto !== o.niz.mjesto || q.y > 1300) continue
      // stoje uz zid, tamo gdje treba da izađu; odvod je malo dalje, da se ne preklopi sa vodom
      const [a, b] = [na(q.x / 1000), od(q.sta === 'odvod' ? 0.25 : 0.12)]
      s += znakPrikljucka(vodoravno ? a : b, vodoravno ? b : a, q.sta)
    }
    // bočni niz kreće iza ugla: ugaoni element je već kotiran na glavnom zidu
    const ugao = (e: { vrsta: string }) => !vodoravno && o.ugao !== null && e.vrsta === 'praznina'
    const kote = o.donji.filter((e) => !ugao(e)).flatMap((e) => [e.a, e.b])
    s += lanac(kote, na, od(0.6) + (od(0.61) > od(0.6) ? 26 : -26), ispis, !vodoravno)
  }
  const px = RUB + w + 40
  const pw = LIST_W - RUB - px
  let y = VRH + 18
  let d = ''
  const naslov = (n: string) => {
    d += natpis(px, y, n, 'naslov', lijevo)
    y += 28
  }
  const red = (a: string, b: string) => {
    d +=
      linija(px, y - 17, px + pw, y - 17, 'crta') +
      natpis(px, y, a, 'obicno', lijevo) +
      natpis(px + pw, y, b, 'jako', desno)
    y += 24
  }
  naslov(imeKuhinje(k, j))
  red(t.moja.sirina, String(k.prostor.sirina * 10))
  red(t.moja.dubina, String(k.prostor.dubina * 10))
  red(t.moja.visina, String(k.prostor.visina * 10))
  for (const o of k.otvori)
    red(
      popuni(o.vrsta === 'vrata' ? M.otvorVrata : M.otvorProzor, { zid: r.malo(r.mjesto(o.zid)) }),
      popuni(o.vrsta === 'vrata' ? M.mjereVrata : M.mjereProzora, {
        od: o.od * 10,
        s: o.sirina * 10,
        v: o.visina * 10,
        p: o.parapet * 10,
      }),
    )
  for (const [ime, q] of [
    [M.vodaSada, k.voda],
    [M.strujaSada, k.struja],
  ] as const)
    red(ime, popuni(M.odUgla, { zid: r.malo(r.mjesto(q.zid)), od: q.od * 10 }))
  y += 16
  naslov(M.prikljucci)
  d += natpis(px, y, M.prikljucciOpis, 'tiho', lijevo)
  y += 24
  const vise = O.length > 1
  for (const p of x.prikljucci) {
    d += znakPrikljucka(px + 6, y - 5, p.sta)
    d += linija(px, y - 17, px + pw, y - 17, 'crta')
    d += natpis(px + 22, y, `${p.oznaka} ${M[p.sta]}${vise ? `, ${r.malo(r.mjesto(p.mjesto))}` : ''}`, 'obicno', lijevo)
    d += natpis(px + pw, y, `${p.x} / ${p.y}`, 'jako', desno)
    y += 24
  }
  return {
    naslov: M.naslov,
    svg:
      u(RUB, VRH, s) +
      d +
      natpis(RUB, DNO, `${M.mm} ${M.provjera}`, 'tiho', lijevo) +
      natpis(LIST_W - RUB, DNO, popuni(t.nac.datum, { datum }), 'tiho', desno),
  }
}

function listPresjeka(k: Kuhinja, j: Jezik, x: Izrada): Sadrzina {
  const M = tekst(j).izr
  const sta: ('donji' | 'visoki' | 'ostrvo')[] = ['donji']
  if (x.pozicije.some((p) => jeVisok(p.vrsta))) sta.push('visoki')
  if (x.pozicije.some((p) => p.mjesto === 'ostrvo')) sta.push('ostrvo')
  const w = SIRINA / 3
  return {
    naslov: M.presjek,
    svg:
      sta
        .map((q, i) =>
          u(
            RUB + i * w,
            VRH + 18,
            natpis(0, 0, M.presjeci[q], 'naslov', lijevo) + u(0, 8, crtajPresjek(k, q, w - 16, 640)),
          ),
        )
        .join('') + natpis(RUB, DNO, `${M.mm} ${M.ogledno}`, 'tiho', lijevo),
  }
}

const mjera = (d: Dio) => `${d.a} × ${d.b}`
function imeOkova(j: Jezik, o: Okov, sirina = true) {
  const M = tekst(j).izr
  return o.mm && sirina ? popuni(M.okov[o.ime], { mm: o.mm }) : popuni(M.okov[o.ime], { mm: '' }).trim()
}

function listoviElemenata(j: Jezik, x: Izrada): Sadrzina[] {
  const t = tekst(j)
  const M = t.izr
  const grupe = new Map<string, { p: Pozicija; oznake: string[] }>()
  for (const p of x.pozicije) {
    if (!p.dijelovi.length) continue
    const kljuc = JSON.stringify([p.vrsta, p.sirina, p.dijelovi, p.okov])
    const g = grupe.get(kljuc)
    if (g) g.oznake.push(p.oznaka)
    else grupe.set(kljuc, { p, oznake: [p.oznaka] })
  }
  const kartice = [...grupe.values()]
  const [kw, kh] = [(SIRINA - 48) / 3, 338]
  const r: Sadrzina[] = []
  for (let i = 0; i < kartice.length; i += 6)
    r.push({
      naslov: M.elementi,
      svg:
        kartice
          .slice(i, i + 6)
          .map(({ p, oznake }, q) => {
            const m = Math.min(104 / p.sirina, 210 / p.visina) * 1000
            const x0 = 46 + (104 - (p.sirina / 1000) * m) / 2
            const y0 = 46 + 210
            const T: Mjerilo = { x: (v) => x0 + v * m, y: (v) => y0 - (v - p.y0 / 1000) * m, m }
            let s = linija(0, 0, kw, 0, 'glavna')
            s += natpis(0, 24, oznake.join(', '), 'jako', lijevo)
            s += natpis(kw, 24, `${t.elementi[p.vrsta]}, ${p.sirina}`, 'obicno', desno)
            s += ploceElementa(p, T, 0, false)
            s += lanac([p.y0 / 1000, (p.y0 + p.visina) / 1000], T.y, x0 - 14, (v) => Math.round(v * 1000), true)
            s += lanac([0, p.sirina / 1000], T.x, y0 + 26, (v) => Math.round(v * 1000))
            s += natpis(98, y0 + 46, popuni(M.dubina, { mm: p.dubina }), 'sitno')
            let y = 52
            for (const d of p.dijelovi) {
              s += natpis(
                172,
                y,
                `${d.kom} × ${M.dijelovi[d.ime]}${d.ime === 'bok' && d.mat !== 'korpus' && !p.crtez.otvoren ? `, ${M.uBoji}` : ''}`,
                'red',
                lijevo,
              )
              s += natpis(kw, y, mjera(d), 'red j', desno)
              y += 18
            }
            y += 6
            for (const o of p.okov) {
              s += natpis(
                172,
                y,
                `${o.kom} × ${imeOkova(j, o, o.ime === 'ladicaPlitka' || o.ime === 'ladicaDuboka')}`,
                'red t',
                lijevo,
              )
              y += 18
            }
            y = Math.max(y + 4, y0 + 62)
            for (const n of p.napomene)
              for (const red of prelomi(popuni(M.napomene[n], napomenaMjere(p)), kw, 14)) {
                if (y > kh - 8) break
                s += natpis(0, y, red, 'sitno', lijevo)
                y += 16
              }
            return u(RUB + (q % 3) * (kw + 24), VRH + 2 + Math.floor(q / 3) * (kh + 4), s)
          })
          .join('') + natpis(RUB, DNO + 4, `${M.mm} ${M.gotoveMjere}`, 'tiho', lijevo),
    })
  return r
}
const napomenaMjere = (p: Pozicija) => ({
  izrez: p.dijelovi.find((d) => d.izrez)?.izrez ?? '',
  s: I.rernaNisa.sirina,
  v: I.rernaNisa.visina,
  n: I.frizider.nisa,
})

function listoviPloce(j: Jezik, x: Izrada): Sadrzina[] {
  const t = tekst(j)
  const M = t.izr
  const r = recenice(j)
  const m = Math.min(0.32, (SIRINA - 70) / Math.max(1, ...x.ploce.map((p) => p.duzina)))
  const listovi: string[] = ['']
  let y = VRH + 18
  for (const p of x.ploce) {
    const visina = p.dubina * m + 104
    if (y + visina > DNO - 20) {
      listovi.push('')
      y = VRH + 18
    }
    const X = 52
    const Y = 22
    const [w, h] = [p.duzina * m, p.dubina * m]
    let s = natpis(0, 0, `${p.oznaka}, ${r.malo(r.mjesto(p.mjesto))}`, 'naslov', lijevo)
    s += natpis(150, 0, `${p.duzina} × ${p.dubina} × ${I.ploca.debljina}`, 'jako', lijevo)
    if (p.spoj) s += natpis(330, 0, p.spoj === 'lijevo' ? M.spojLijevo : M.spojDesno, 'tiho', lijevo)
    s += oznaka('rect', { x: X, y: Y, width: w, height: h, class: 'korpus' })
    const ivice = [0, p.duzina]
    for (const z of p.izrezi) {
      const [a, dubina] = [z.x - z.sirina / 2, z.dubina]
      ivice.push(a, a + z.sirina)
      const zy = Y + (p.dubina - z.odIvice - dubina) * m
      s += oznaka('rect', { x: X + a * m, y: zy, width: z.sirina * m, height: dubina * m, class: 'izrez' })
      s += natpis(X + z.x * m, zy + (dubina * m) / 2 - 4, M.izrez[z.sta], 'sitno')
      s += natpis(X + z.x * m, zy + (dubina * m) / 2 + 13, `${z.sirina} × ${dubina}`, 'jako')
      if (z.odIvice)
        s += natpis(X + (a + z.sirina) * m + 6, Y + h - (z.odIvice * m) / 2 + 4, z.odIvice, 'sitno', lijevo)
    }
    const f = (v: number) => Math.round(v)
    s += lanac(ivice, (v) => X + v * m, Y + h + 24, f)
    s += lanac([0, p.dubina], (v) => Y + v * m, X - 14, f, true)
    s += natpis(X, Y + h + 58, M.prednja, 'sitno', lijevo)
    listovi[listovi.length - 1] += u(RUB, y, s)
    y += visina
  }
  return listovi.map((s) => ({ naslov: M.ploca, svg: s + natpis(RUB, DNO, M.plocaNapomena, 'tiho', lijevo) }))
}

const kvadrata = (d: Dio[]) => d.reduce((s, x) => s + (x.a * x.b * x.kom) / 1e6, 0)
function listoviKrojne(k: Kuhinja, j: Jezik, x: Izrada): Sadrzina[] {
  const M = tekst(j).izr
  const sve = krojna(x)
  const zarez = (v: number, n = 1) => (j === 'me' ? v.toFixed(n).replace('.', ',') : v.toFixed(n))
  const boja: Partial<Record<Materijal, string>> = {
    dekor: imeIzbora(j, 'boja', k.izbor.boja),
    dekorGore: imeIzbora(j, 'boja', k.izbor.bojaGore),
    ploca: imeIzbora(j, 'ploca', k.izbor.ploca),
    obloga: imeIzbora(j, 'obloga', k.izbor.obloga),
  }
  const kant = ([a, b]: Dio['kant']) =>
    a || b
      ? [a ? `${a} ${a > 1 ? M.duze : M.duza}` : '', b ? `${b} ${b > 1 ? M.krace : M.kraca}` : '']
          .filter(Boolean)
          .join(', ')
      : M.bez
  const blokovi = [...new Set(sve.map((d) => d.mat))].map((mat): Blok => {
    const redovi = sve.filter((d) => d.mat === mat)
    const ivica =
      redovi.reduce((s, d) => s + (d.kant[0] * Math.max(d.a, d.b) + d.kant[1] * Math.min(d.a, d.b)) * d.kom, 0) / 1000
    const ukupno = popuni(ivica ? M.ukupnoKant : M.ukupno, { m2: zarez(kvadrata(redovi)), m: zarez(ivica) })
    return {
      naslov: `${popuni(M.materijali[mat], { boja: boja[mat] ?? '' })}, ${ukupno}`,
      kolone: [
        { ime: M.dio, w: 230 },
        { ime: M.duzina, w: 100, desno: true, jako: true },
        { ime: M.sirina, w: 100, desno: true, jako: true },
        { ime: M.debljina, w: 100, desno: true },
        { ime: M.komada, w: 90, desno: true, jako: true },
        { ime: M.kant, w: 170 },
        { ime: M.za, w: 302 },
      ],
      redovi: redovi.map((d) => [
        d.izrez ? `${M.dijelovi[d.ime]}, ${popuni(M.isjecak, { mm: d.izrez })}` : M.dijelovi[d.ime],
        String(d.a),
        String(d.b),
        String(d.d),
        String(d.kom),
        kant(d.kant),
        d.oznake.join(', ') || M.zajednicko,
      ]),
    }
  })
  return tabele(blokovi, M.krojna).map((l) => ({
    ...l,
    svg: l.svg + natpis(RUB, DNO, `${M.mm} ${M.gotoveMjere}`, 'tiho', lijevo),
  }))
}

function listoviOkova(k: Kuhinja, j: Jezik, x: Izrada): Sadrzina[] {
  const M = tekst(j).izr
  const kolone = (zadnja: string): Blok['kolone'] => [
    { ime: M.visina, w: 80, desno: true, jako: true },
    { ime: M.sirina, w: 80, desno: true, jako: true },
    { ime: M.komada, w: 60, desno: true, jako: true },
    { ime: M.otvaranje, w: 170 },
    { ime: zadnja, w: 128 },
  ]
  const F = frontovi(x)
  const front = (gore: boolean): Blok => ({
    naslov: popuni(gore ? M.frontoviGore : M.frontoviDolje, {
      boja: imeIzbora(j, 'boja', gore ? k.izbor.bojaGore : k.izbor.boja),
      oblik: recenice(j).malo(imeIzbora(j, 'front', k.izbor.front)),
    }),
    kolone: kolone(M.za),
    redovi: F.filter((f) => f.gore === gore).map((f) => [
      String(f.visina),
      String(f.sirina),
      String(f.kom),
      f.sarke ? `${M.tip[f.tip]}, ${f.sarke}` : M.tip[f.tip],
      f.oznake.join(', '),
    ]),
  })
  const okov: Blok = {
    naslov: M.okovNaslov,
    kolone: [
      { ime: M.komada, w: 80, desno: true, jako: true },
      { ime: M.okovSta, w: 438 },
    ],
    redovi: sviOkovi(x).map((o) => [
      o.ime === 'zlijeb' ? `${((o.mm ?? 0) / 1000).toFixed(1).replace('.', j === 'me' ? ',' : '.')} m` : String(o.kom),
      imeOkova(j, o),
    ]),
  }
  const r = tabele([front(false), front(true), okov], M.frontoviOkov, 2)
  // napomene stoje na kraju, na svom listu, da se ne izgube među tabelama
  const N = M.opste.split('|')
  let y = VRH + 20
  let s = ''
  for (const [i, n] of N.entries()) {
    s += natpis(0, y, `${i + 1}.`, 'jako', lijevo)
    for (const red of prelomi(n, 900)) {
      s += natpis(32, y, red, 'obicno', lijevo)
      y += 24
    }
    y += 12
  }
  y += 24
  s += natpis(0, y, M.potvrda, 'naslov', lijevo)
  for (const [i, p] of [M.mjerio, M.datumMjerenja, M.potpis].entries()) {
    const a = i * 340
    s += linija(a, y + 74, a + 300, y + 74, 'crta') + natpis(a, y + 98, p, 'tiho', lijevo)
  }
  return [
    ...r.map((l) => ({ ...l, svg: l.svg + natpis(RUB, DNO, `${M.mm} ${M.frontNapomena}`, 'tiho', lijevo) })),
    { naslov: M.napomeneNaslov, svg: u(RUB, 0, s) },
  ]
}
