// Zajedničko za oba pravca: ogledna cijena, nacrt i tlocrt koji prate stanje kuhinje.
import { raspored } from './raspored.js'
export { raspored }
export const FRONT = {
  orah: { ime: 'Orah', vrsta: 'furnir', el: 1080, ostrvo: 760 },
  hrast: { ime: 'Svijetli hrast', vrsta: 'furnir', el: 1080, ostrvo: 760 },
  plava: { ime: 'Plava', vrsta: 'ramovana, mat lak', el: 930, ostrvo: 640 },
  tamna: { ime: 'Tamna i orah', vrsta: 'mat lak i furnir', el: 885, ostrvo: 600 },
  maslina: { ime: 'Maslinasta', vrsta: 'mat lak', el: 760, ostrvo: 540 },
  kreda: { ime: 'Kreda', vrsta: 'melamin', el: 590, ostrvo: 420 },
}
export const PLOCA = { kamen: { ime: 'Svijetli kamen', m: 295 }, travertin: { ime: 'Travertin', m: 340 }, tamni: { ime: 'Tamni kamen', m: 330 }, hrast: { ime: 'Dekor hrasta', m: 85 } }
// ostali izbori: razlika u odnosu na osnovni izbor, po metru zida (m) ili po kuhinji (k)
export const OBLOGA = { kamen: { ime: 'Svijetli kamen', m: 0 }, travertin: { ime: 'Travertin', m: 45 }, tamni: { ime: 'Tamni kamen', m: 35 }, plocice: { ime: 'Bijele pločice', m: -95 } }
export const RUCKA = { zlijeb: { ime: 'Žlijeb, bez ručke', m: 0 }, crna: { ime: 'Crna ručka', m: -38 }, mesing: { ime: 'Mesingana ručka', m: -14 } }
export const SLAVINA = { bronza: { ime: 'Bronza', k: 0 }, crna: { ime: 'Crna', k: -30 }, celik: { ime: 'Čelik', k: -70 } }
export const ZID = { bijela: { ime: 'Bijela' }, pijesak: { ime: 'Pijesak' }, siva: { ime: 'Siva' }, zelena: { ime: 'Zelena' } }
export const POD = { hrast: { ime: 'Hrast' }, tamni: { ime: 'Tamni hrast' }, sivi: { ime: 'Sivi hrast' } }
export const KLASA = { osnovna: { ime: 'Osnovna', c: 1450 }, srednja: { ime: 'Srednja', c: 2350 }, visoka: { ime: 'Visoka', c: 4900 } }
export const VRSTA = { boja: FRONT, ploca: PLOCA, obloga: OBLOGA, rucka: RUCKA, slavina: SLAVINA, zid: ZID, pod: POD }
export const NAZIV = { boja: 'Frontovi', rucka: 'Otvaranje', ploca: 'Radna ploča', obloga: 'Zidna obloga', ostrvo: 'Ostrvo', slavina: 'Slavina', led: 'Svjetlo ispod visećih', zid: 'Boja zida', pod: 'Pod', W: 'Dužina zida' }
const OSN = { obloga: 'kamen', rucka: 'zlijeb', slavina: 'bronza', zid: 'bijela', pod: 'hrast', led: true, red: null }
// šest kuhinja iz speca; cijena „od“ računa se istim obračunom kao u konfiguratoru
export const SEST = [
  { id: 'bijela', nivo: 'Osnovna', oblik: 'Jedan zid', opis: 'Bijeli fronti, ploča u dekoru hrasta. Mali prostor izgleda šire.', ime: 'Bijela sa hrastom', W: 2.7, boja: 'kreda', ploca: 'hrast', ostrvo: false, slika: 'kreda' },
  { id: 'maslinasta', nivo: 'Osnovna', oblik: 'Mali L', opis: 'Prigušena zelena, mat. Topla i kad je dan oblačan.', ime: 'Maslinasta', W: 2.7, boja: 'maslina', ploca: 'kamen', ostrvo: false, slika: 'maslina' },
  { id: 'tamna', nivo: 'Srednja', oblik: 'L', opis: 'Orah gore, antracit dolje, svjetlo između.', ime: 'Tamna sa drvetom', W: 3.6, boja: 'tamna', ploca: 'tamni', ostrvo: false, slika: 'tamna' },
  { id: 'plava', nivo: 'Srednja', oblik: 'U', opis: 'Ramovani fronti u plavoj koja ne umara.', ime: 'Plava ramovana', W: 3.6, boja: 'plava', ploca: 'kamen', ostrvo: false, slika: 'plava' },
  { id: 'hrast', nivo: 'Premium', oblik: 'Paralelna', opis: 'Dva reda, svijetli hrast i travertin.', ime: 'Svijetli hrast i travertin', W: 4.05, boja: 'hrast', ploca: 'travertin', ostrvo: true, slika: 'hrast' },
  { id: 'orah', nivo: 'Premium', oblik: 'Sa ostrvom', opis: 'Jedno stablo preko svih frontova.', ime: 'Orah i kamen', W: 4.2, boja: 'orah', ploca: 'kamen', ostrvo: true, slika: 'orah' },
]
const SL = { ladice: 'l', masina: 'm', sudopera: 's', vrata: 'v' }
export const adresa = k => { k = { ...OSN, ...k }; const q = [`boja=${k.boja}`, `ploca=${k.ploca}`, `zid=${Math.round(k.W * 100)}`, `ostrvo=${k.ostrvo ? 1 : 0}`, `obloga=${k.obloga}`]; for (const [a, p] of [['rucka'], ['slavina'], ['zid', 'boja_zida'], ['pod']]) if (k[a] !== OSN[a]) q.push(`${p || a}=${k[a]}`); if (!k.led) q.push('led=0'); if (k.red) q.push('red=' + k.red.map(e => SL[e.v] + Math.round(e.s * 100)).join('')); return q.join('&') }
// čita kuhinju iz linka; sve što se ne prepozna vraća kao spisak, da kupac zna šta nije preneseno
export function izAdrese(t) { const q = new URLSearchParams(t), k = { ...OSN, boja: 'orah', ploca: 'kamen', ostrvo: true, W: 4.2 }, lose = []
  for (const [a, p] of [['boja'], ['ploca'], ['obloga'], ['rucka'], ['slavina'], ['zid', 'boja_zida'], ['pod']]) { const v = q.get(p || a); if (v == null) continue; if (Object.hasOwn(VRSTA[a], v)) k[a] = v; else lose.push(NAZIV[a].toLowerCase()) } if (!q.get('obloga') && k.ploca === 'tamni') k.obloga = 'tamni'
  const w = q.get('zid'); if (w != null) { if (+w >= 270 && +w <= 420) k.W = Math.round(+w) / 100; else lose.push('dužina zida') } k.ostrvo = q.get('ostrvo') !== '0'; k.led = q.get('led') !== '0'
  const V = { l: 'ladice', m: 'masina', s: 'sudopera', v: 'vrata' }, r = (q.get('red') || '').match(/[lmsv]\d\d/g); if (r) { const n = r.map(t => ({ v: V[t[0]], s: +t.slice(1) / 100 })), z = raspored(k.W - 1.2).niz.reduce((a, e) => a + e.s, 0); if (Math.abs(n.reduce((a, e) => a + e.s, 0) - z) < .001) k.red = n; else lose.push('redoslijed elemenata') } return { k, lose } }
export const puna = k => { const r = raspored(k.W - 1.2); return { ostrvo: true, ...OSN, ...k, niz: k.red || r.niz, popuna: r.popuna } }
export let klasa = 'srednja'; export const postaviKlasu = v => { if (KLASA[v]) { klasa = v; try { sessionStorage.setItem('klasa', v) } catch {} } }; try { postaviKlasu(sessionStorage.getItem('klasa')) } catch {}
export const na50 = x => Math.round(x / 50) * 50
export const broj = x => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
export const metar = x => x.toFixed(2).replace('.', ',') + ' m'
export function cijena(k, saUredjajima = false) {
  const UREDJAJI = KLASA[klasa].c, doplata = (OBLOGA[k.obloga]?.m || 0) * (k.W - 1.2) + (RUCKA[k.rucka]?.m || 0) * k.W + (SLAVINA[k.slavina]?.k || 0) - (k.led === false ? 160 : 0), f = FRONT[k.boja], p = PLOCA[k.ploca], lad = k.niz.filter(e => e.v === 'ladice').length * 2 + (k.ostrvo ? 8 : 0), o = k.ostrvo ? 1 : 0
  const s = [['Elementi', k.W * f.el + 2.5 * f.ostrvo * o], ['Radna ploča', (k.W - 1.2 + 4.3 * o) * p.m], ['Okov, obloga i oprema', lad * 42 + doplata]]
  s.push(['Montaža', s.reduce((a, b) => a + b[1], 0) * .1])
  const uk = s.reduce((a, b) => a + b[1], 0), u = saUredjajima ? UREDJAJI : 0
  return { stavke: s.map(([a, b]) => [a, na50(b)]), uk, uredjaji: UREDJAJI, od: na50(uk * .9 + u), do: na50(uk * 1.1 + u) }
}
export const raspon = c => `${broj(c.od)}–${broj(c.do)} €`
export const iznos = d => d === 0 ? 'isto' : `${d > 0 ? '+' : '−'}${broj(Math.abs(d))} €`
export function razlike(k) { // šta najviše mijenja cijenu
  const o = cijena(k).uk, r = []
  for (const b of k.boja === 'kreda' ? ['maslina', 'orah'] : ['kreda']) r.push([`Frontovi: ${FRONT[b].ime.toLowerCase()}`, na50(cijena({ ...k, boja: b }).uk - o), 'boja', b])
  for (const p in PLOCA) if (p !== k.ploca) r.push([`Ploča: ${PLOCA[p].ime.toLowerCase()}`, na50(cijena({ ...k, ploca: p }).uk - o), 'ploca', p])
  if (k.ostrvo) r.push(['Bez ostrva', na50(cijena({ ...k, ostrvo: false }).uk - o), 'ostrvo', '0'])
  return r.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3)
}

// ---------- crteži (u pikselima, da debljina linija i slova ostanu isti) ----------
const NS = 'http://www.w3.org/2000/svg'
const el = (r, t, a, tx) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (tx != null) e.textContent = tx; r.append(e); return e }
const redom = k => { let x = k.popuna; const r = k.niz.map(e => { const o = { ...e, x }; x += e.s; return o }); r.push({ v: 'rerna', s: .6, x }, { v: 'frizider', s: .6, x: x + .6 }); return r }

export function izgledZida(svg, k, { mjere = true, vrh = 26, dno = 24, izabran = null } = {}) {
  svg.textContent = ''
  const kt = mjere && svg.dataset.kote != null, Wp = svg.clientWidth, Hp = svg.clientHeight; if (kt) vrh = Math.max(vrh, 44); const m = Math.min((Wp - 4 - (kt ? 74 : 0)) / 4.2, (Hp - (mjere ? vrh + dno : 4)) / 2.43), X = 2 + (Wp - 4 - k.W * m) * (svg.dataset.poravnaj === 'lijevo' ? 0 : .5), Y = Hp - (mjere ? dno : 2)
  svg.setAttribute('viewBox', `0 0 ${Wp} ${Hp}`)
  const kv = (x, y0, y1, w, c = 'el') => el(svg, 'rect', { x: X + x * m + .5, y: Y - y1 * m, width: Math.max(1, w * m - 1), height: (y1 - y0) * m, class: c })
  const li = (a, b, c, d, cl) => el(svg, 'line', { x1: X + a * m, y1: Y - b * m, x2: X + c * m, y2: Y - d * m, class: cl })
  if (k.popuna > .004) { kv(0, .09, .86, k.popuna, 'el popuna'); kv(0, 1.45, 2.43, k.popuna, 'el popuna') }
  for (const [ei, e] of redom(k).entries()) {
    if (ei === izabran) kv(e.x, 0, 2.43, e.s, 'izabran')
    if (e.v === 'frizider') { kv(e.x, .09, .86, e.s); kv(e.x, .86, 2.43, e.s) }
    else if (e.v === 'rerna') { kv(e.x, .09, .86, e.s); kv(e.x, .865, 1.455, e.s, 'el rerna'); kv(e.x, 1.46, 2.43, e.s) }
    else {
      if (e.v === 'ladice') { kv(e.x, .09, .47, e.s); kv(e.x, .495, .86, e.s) } else if (e.s > .65) { kv(e.x, .09, .86, e.s / 2); kv(e.x + e.s / 2, .09, .86, e.s / 2) } else kv(e.x, .09, .86, e.s)
      const n = e.s > .65 ? 2 : 1; for (let i = 0; i < n; i++) kv(e.x + e.s * i / n, 1.45, 2.43, e.s / n)
    }
    if (svg.dataset.bira != null && ei < k.niz.length) { const d = kv(e.x, 0, 2.43, e.s, 'dodir'); d.dataset.el = ei }
    if (mjere) el(svg, 'text', { x: X + (e.x + e.s / 2) * m, y: Y + 17, class: 'sir', 'text-anchor': 'middle' }, Math.round(e.s * 100))
  }
  el(svg, 'rect', { x: X, y: Y - .92 * m, width: (k.W - 1.2) * m, height: Math.max(2, .035 * m), class: 'ploca' })
  if (mjere) { const y = 2.43 + 10 / m; li(0, y, k.W, y, 'kota'); li(0, y - 5 / m, 0, y + 5 / m, 'kota'); li(k.W, y - 5 / m, k.W, y + 5 / m, 'kota')
    if (kt) { el(svg, 'text', { x: X + k.W * m / 2, y: Y - y * m - 9, class: 'mjt', 'text-anchor': 'middle' }, metar(k.W)); let q = 0; for (const [a, b] of [[0, .92], [.92, 1.45], [1.45, 2.43]]) { const x = k.W + 14 / m; li(x, a, x, b, 'kota'); li(x - 5 / m, a, x + 5 / m, a, 'kota'); li(x - 5 / m, b, x + 5 / m, b, 'kota'); el(svg, 'text', { x: X + x * m + 10, y: Y - (a + b) / 2 * m + 5, class: 'mjt' }, Math.round((b - a) * 100)) } } }
  return { X, m, Y }
}

export function tlocrt(svg, k, kam) {
  svg.textContent = ''
  const Wp = svg.clientWidth, Hp = svg.clientHeight, m = Math.min((Wp - 8) / 5.6, (Hp - 8) / 5.4), X = (Wp - 5.52 * m) / 2 + 1.3 * m, Y = 4
  svg.setAttribute('viewBox', `0 0 ${Wp} ${Hp}`)
  const kv = (x, z, w, d, c) => el(svg, 'rect', { x: X + x * m, y: Y + z * m, width: w * m, height: d * m, class: c })
  el(svg, 'path', { d: `M${X - 1.3 * m},${Y + 5.3 * m}V${Y}H${X + 4.22 * m}V${Y + 5.3 * m}`, class: 'zid' })
  el(svg, 'line', { x1: X - 1.3 * m, x2: X - 1.3 * m, y1: Y + .55 * m, y2: Y + 4.95 * m, class: 'prozor' })
  const xL = 4.2 - k.W; for (const e of redom(k)) kv(xL + e.x, 0, e.s, .6, 'el')
  if (k.popuna > .004) kv(xL, 0, k.popuna, .6, 'el popuna')
  if (k.ostrvo) kv(.55, 1.75, 2.5, .95, 'el ostrvo')
  if (!kam) return
  const a = [X + kam.x * m, Y + Math.min(5.1, kam.z) * m], s = Math.atan2(kam.cz - kam.z, kam.cx - kam.x), r = .9 * m, u = .42
  el(svg, 'path', { d: `M${a}L${a[0] + Math.cos(s - u) * r},${a[1] + Math.sin(s - u) * r}A${r},${r} 0 0 1 ${a[0] + Math.cos(s + u) * r},${a[1] + Math.sin(s + u) * r}Z`, class: 'pogled' })
  el(svg, 'circle', { cx: a[0], cy: a[1], r: 3.5, class: 'oko' })
}

// ---------- pravila kuhinje (početna; majstor ih potvrđuje) ----------
export const IME_EL = { ladice: 'Ladice', masina: 'Mašina za suđe', sudopera: 'Sudopera', vrata: 'Ormarić sa vratima' }
export function provjeri(k) { const n = k.niz, m = n.findIndex(e => e.v === 'masina'), s = n.findIndex(e => e.v === 'sudopera'), o = []
  if (m >= 0 && s >= 0 && Math.abs(m - s) !== 1) o.push({ el: m, tekst: 'Mašina za suđe je daleko od sudopere. Cijevi za vodu i odvod idu od sudopere do nje.', kratko: 'Mašina je daleko od sudopere', ispravi: () => { const r = [...n], [x] = r.splice(m, 1), t = r.findIndex(e => e.v === 'sudopera'); r.splice(m < s ? t : t + 1, 0, x); return r }, uradjeno: 'Mašina je sada odmah uz sudoperu.' })
  if (!n.some(e => e.v === 'ladice') && !k.ostrvo) o.push({ el: 0, tekst: 'Kuhinja nema nijednu ladicu. Zamijenite jedan ormarić ladicama ili dodajte ostrvo.', kratko: 'Nema nijedne ladice' }); return o }
export const DIJELI = { .9: [.45, .45], .8: [.4, .4], .6: [.3, .3] }

// ---------- posljednja kuhinja ostaje u ovom uređaju ----------
const KLJUC = 'taman-kuhinja'
export const zapamti = k => { try { localStorage.setItem(KLJUC, adresa(k)) } catch {} }
export const zapamcena = () => { try { return localStorage.getItem(KLJUC) } catch { return null } }

const el2 = (t, k, tx) => { const e = document.createElement(t); if (k) e.className = k; if (tx != null) e.textContent = tx; return e }
const red2 = (a, b) => { const r = el2('div'); r.append(el2('dt', '', a), el2('dd', '', b)); return r }
export const vrijednost = (k, a) => a === 'W' ? metar(k.W) : a === 'ostrvo' ? k.ostrvo ? 'sa ostrvom' : 'bez ostrva' : a === 'led' ? k.led === false ? 'bez svjetla' : 'LED traka' : (VRSTA[a][k[a]] || {}).ime
export const spisak = k => { k = puna(k); const m = new Map(), d = (n, s) => { const c = `${n} ${Math.round(s * 100)}`; m.set(c, (m.get(c) || 0) + 1) }; k.niz.forEach(e => { d('Donji, ' + IME_EL[e.v].toLowerCase(), e.s); const n = e.s > .65 ? 2 : 1; for (let i = 0; i < n; i++) d('Viseći', e.s / n) }); d('Visoki, rerna', .6); d('Visoki, frižider', .6); if (k.ostrvo) for (let i = 0; i < 4; i++) d('Ostrvo, ladice', .6); if (k.popuna > .004) d('Popuna', k.popuna); return [...m].map(([a, n]) => ({ ime: a.replace(/ \d+$/, ''), cm: +a.match(/\d+$/)[0], n })) }

// ---------- povezivanje bilo koje stranice sa kuhinjom ----------
const $$ = s => document.querySelectorAll(s)
export function ispuni(k, sa = false) { // sve što na stranici prikazuje jednu kuhinju
  k = puna(k); const c = cijena(k, sa), pisi = (s, f) => $$(s).forEach(e => { e.textContent = f(e) })
  pisi('[data-cijena]', () => raspon(c)); pisi('[data-duzina]', () => metar(k.W)); pisi('[data-uredjaji]', () => broj(c.uredjaji) + ' €'); pisi('[data-klasa-ime]', () => `Uređaji, ${KLASA[klasa].ime.toLowerCase()} klasa`)
  pisi('[data-izabrano]', e => vrijednost(k, e.dataset.izabrano))
  for (const v of ['boja', 'ploca', 'obloga', 'rucka', 'slavina']) pisi(`[data-razlika-${v}]`, e => { const n = e.getAttribute(`data-razlika-${v}`); return n === k[v] ? 'izabrano' : iznos(na50(cijena({ ...k, [v]: n }).uk - cijena(k).uk)) })
  $$('[data-klasa]').forEach(e => e.setAttribute('aria-checked', e.dataset.klasa === klasa)); pisi('[data-razlika-klasa]', e => broj(KLASA[e.dataset.razlikaKlasa].c) + ' €')
  $$('[data-stavke]').forEach(e => e.replaceChildren(...c.stavke.map(([a, b]) => red2(a, broj(b) + ' €'))))
  $$('[data-razlike]').forEach(e => e.replaceChildren(...razlike(k).map(([a, d, v, n]) => { const li = el2('li'), b = el2('button'); b.type = 'button'; b.append(el2('span', '', a), el2('b', '', iznos(d))); b.onclick = () => document.querySelector(`button[data-${v}="${n}"]`)?.click(); li.append(b); return li })))
  $$('[data-izbori]').forEach(e => e.replaceChildren(...['W', 'boja', 'rucka', 'ploca', 'obloga', 'ostrvo', 'slavina', 'led', 'zid', 'pod'].map(a => red2(NAZIV[a], vrijednost(k, a)))))
  $$('[data-spisak]').forEach(e => e.replaceChildren(...spisak(k).map(x => { const r = el2('tr'); r.append(el2('td', '', x.ime), el2('td', '', `${x.cm} cm`), el2('td', '', `${x.n} kom.`)); return r })))
  pisi('[data-elemenata]', () => k.niz.length + 2); pisi('[data-popuna]', () => k.popuna > .004 ? Math.round(k.popuna * 100) + ' cm' : 'nema'); pisi('[data-razlika-ostrvo]', () => iznos(na50(cijena({ ...k, ostrvo: !k.ostrvo }).uk - cijena(k).uk)))
  $$('[data-veza]').forEach(e => { const u = e.dataset.veza; e.href = u + (u.includes('?') ? '&' : '?') + adresa(k) })
}
export function povezi() {
  let k = null, sa = false, z = 0, iz = null
  const T = () => window.__t, oko = () => { const t = T(); return t && { x: t.kam.position.x, z: t.kam.position.z, cx: t.kon.target.x, cz: t.kon.target.z } }
  const plan = () => $$('[data-tlocrt]').forEach(s => s.clientWidth && k && tlocrt(s, k, oko()))
  const crtezi = () => { if (!k) return; $$('[data-nacrt]').forEach(s => s.clientWidth && izgledZida(s, k, { izabran: iz })); plan() }
  // upozorenje stoji na samom mjestu, a isti tekst i u traci
  const upoz = document.querySelector('#upozorenje'), tac = document.querySelector('#tacka'), obr = document.querySelector('#obris'), alat = document.querySelector('#alat'), jav = document.querySelector('#javi'); let greske = [], tj = 0
  const javi = t => { if (!jav) return; jav.textContent = t; jav.classList.add('da'); clearTimeout(tj); tj = setTimeout(() => jav.classList.remove('da'), 3600) }
  const okvir = i => { let x = 4.2 - k.W + k.popuna; for (let j = 0; j < i; j++) x += k.niz[j].s; return [x, x + k.niz[i].s] }
  const polozi = pr => { if (!k || !T()) return; const V = T().V3
    if (tac) { tac.hidden = !greske.length; if (greske.length) { const [a, b] = okvir(greske[0].el), p = pr(V((a + b) / 2, .62, .62)); tac.style.transform = `translate(${p[0]}px,${p[1]}px)` } }
    if (obr) { if (iz == null || iz >= k.niz.length) obr.setAttribute('d', ''); else { const [a, b] = okvir(iz), t = [[a, .09], [b, .09], [b, .865], [a, .865]].map(([x, y]) => pr(V(x, y, .612)).slice(0, 2)); obr.setAttribute('d', 'M' + t.map(q => q.join()).join('L') + 'Z') } } }
  const izaberi = i => { iz = i; if (alat) { alat.hidden = i == null; if (i != null) { const e = k.niz[i]; alat.querySelector('[data-el-ime]').textContent = `${IME_EL[e.v]}, ${Math.round(e.s * 100)} cm`; const A = n => alat.querySelector(`[data-radi=${n}]`); A('lijevo').disabled = i === 0; A('desno').disabled = i === k.niz.length - 1; A('zamijeni').disabled = !['ladice', 'vrata'].includes(e.v); A('zamijeni').textContent = e.v === 'vrata' ? 'U ladice' : 'U vrata'; A('podijeli').disabled = !DIJELI[+e.s.toFixed(2)] || e.v === 'sudopera' || e.v === 'masina' } } document.body.classList.toggle('mijenja', i != null); crtezi(); T()?.prikazi() }
  const novi = (r, i) => { T().primijeni({ red: r }); izaberi(i) }
  if (alat) alat.addEventListener('click', e => { const r = e.target.closest('[data-radi]')?.dataset.radi; if (!r) return; const n = k.niz.map(q => ({ ...q })), i = iz; if (r === 'zatvori') return izaberi(null); if (r === 'lijevo') { [n[i - 1], n[i]] = [n[i], n[i - 1]]; novi(n, i - 1) } if (r === 'desno') { [n[i + 1], n[i]] = [n[i], n[i + 1]]; novi(n, i + 1) } if (r === 'zamijeni') { n[i].v = n[i].v === 'vrata' ? 'ladice' : 'vrata'; novi(n, i) } if (r === 'podijeli') { n.splice(i, 1, ...DIJELI[+n[i].s.toFixed(2)].map(s => ({ v: n[i].v, s }))); novi(n, i) } })
  document.addEventListener('element', e => izaberi(e.detail === iz ? null : e.detail)); $$('[data-nacrt][data-bira]').forEach(s => s.addEventListener('click', e => { const i = e.target.dataset?.el; if (i != null) izaberi(+i === iz ? null : +i) }))
  $$('[data-mijenjaj]').forEach(b => { b.onclick = () => izaberi(iz == null ? 0 : null) })
  if (upoz) upoz.addEventListener('click', e => { if (!e.target.closest('[data-ispravi]')) return; const g = greske[0]; if (g?.ispravi) { T().primijeni({ red: g.ispravi() }); izaberi(null); javi(g.uradjeno) } }); if (tac) tac.onclick = () => { upoz.hidden = !upoz.hidden }
  const osvjezi = () => { if (!k) return; ispuni(k, sa); greske = provjeri(k); if (upoz) { upoz.hidden = !greske.length; if (greske.length) { upoz.querySelector('p').textContent = greske[0].tekst; upoz.querySelector('[data-ispravi]').hidden = !greske[0].ispravi } } crtezi(); try { history.replaceState(null, '', '?' + adresa(k)) } catch {} zapamti(k); if (iz != null && iz >= k.niz.length) izaberi(null); T()?.prikazi() }
  document.addEventListener('kuhinja', e => { k = e.detail; osvjezi() }); { const ro = new ResizeObserver(crtezi); ro.observe(document.body); $$('[data-nacrt],[data-tlocrt]').forEach(e => ro.observe(e)) }
  $$('[data-sa-uredjajima]').forEach(e => e.addEventListener('change', () => { sa = e.checked; osvjezi() })); $$('button[data-klasa]').forEach(e => e.addEventListener('click', () => { postaviKlasu(e.dataset.klasa); osvjezi() }))
  // račun se otvara dodirom na cijenu
  const dg = document.querySelector('[data-otvori-cijenu]'), pl = document.querySelector('#racun')
  if (dg && pl) {
    const sta = da => { dg.setAttribute('aria-expanded', da); pl.hidden = !da }; dg.onclick = () => sta(pl.hidden)
    addEventListener('keydown', e => { if (e.key === 'Escape' && !pl.hidden) { sta(false); dg.focus() } })
    document.addEventListener('pointerdown', e => { if (!pl.hidden && !pl.contains(e.target) && !dg.contains(e.target)) sta(false) })
  }
  // dan u kuhinji i šetnja
  $$('[data-dan]').forEach(e => { const f = () => { const v = e.value / 100, s = 7 + v * 14; T()?.dan(v); document.body.classList.toggle('mrak', v > .6); e.style.setProperty('--v', v); const t = `${Math.floor(s)}:${s % 1 >= .5 ? '30' : '00'}`; e.setAttribute('aria-valuetext', t); $$('[data-sat]').forEach(q => { q.textContent = t }) }; e.oninput = f; f() })
  $$('[data-setnja]').forEach(b => { b.onclick = () => { const da = !document.body.classList.contains('hoda'); T()?.setnja(da); izaberi(null) } })
  $$('[data-hod]').forEach(b => { const s = b.dataset.hod, d = e => { e.preventDefault(); T().tipke.add(s) }, g = () => T().tipke.delete(s); b.onpointerdown = d; b.onpointerup = b.onpointerleave = b.onpointercancel = g; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') d(e) }; b.onkeyup = g })
  const up = document.querySelector('#upisW'); if (up) { document.addEventListener('kuhinja', () => { if (document.activeElement !== up) { up.value = Math.round(k.W * 100); g.textContent = ''; up.setAttribute('aria-invalid', false) } }); const g = document.querySelector('[data-greska=W]'), f = () => { const v = +up.value.replace(/\D/g, ''), ok = v >= 270 && v <= 420; g.textContent = ok ? '' : 'U prototipu od 270 do 420 cm.'; up.setAttribute('aria-invalid', !ok); if (ok && Math.round(k.W * 100) !== v) { T().primijeni({ W: v / 100, red: null }); T().prikazi() } }; up.onchange = f; up.onkeydown = e => { if (e.key === 'Enter') f() } }
  const pocetna = location.search, { lose } = izAdrese(pocetna)
  const kreni = () => { const t = T(); t.kon.addEventListener('change', () => { if (!z) z = requestAnimationFrame(() => { z = 0; plan() }) }); t.prati(polozi); const pg = new URLSearchParams(pocetna).get('pogled'); if (pg) document.querySelector(`[data-pogled=${CSS.escape(pg)}]`)?.click(); osvjezi(); if (lose.length) javi(`Iz linka nije preneseno: ${lose.join(', ')}. Ostalo je na mjestu.`) }
  if (T()) kreni(); else document.addEventListener('spremno3d', kreni, { once: true })
}

// rečenica „Želim kuhinju koja je… i dovoljna za…“ vodi do jedne od šest kuhinja
const pr = (ton, prostor, id, zasto) => ({ ton, prostor, zasto, ...SEST.find(k => k.id === id) })
export const PREDLOZI = [
  pr('svijetla', 'mali stan', 'bijela', 'Bijeli fronti i ploča u dekoru hrasta čine mali prostor širim.'),
  pr('topla', 'mali stan', 'maslinasta', 'Prigušena zelena je topla i ne traži mnogo svjetla.'),
  pr('tamna', 'mali stan', 'tamna', 'Orah gore i svjetlo ispod njega drže tamnu kuhinju toplom.'),
  pr('svijetla', 'porodicu', 'hrast', 'Hrast i travertin ostaju svijetli i kad je kuhinja velika.'),
  pr('topla', 'porodicu', 'orah', 'Ostrvo je i radna ploča i sto za doručak.'),
  pr('tamna', 'porodicu', 'tamna', 'Tamni kamen lako podnosi svakodnevno kuvanje.'),
]
export const odCijene = k => `od ${broj(cijena(puna(k)).od)} €`
