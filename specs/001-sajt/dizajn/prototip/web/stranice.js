// Ponašanje svih stranica osim uvoda i konfiguratora; koriste ga obje verzije. Izgled je u HTML-u i CSS-u svake verzije.
import * as K from './kuhinja.js'
import { MATERIJALI, NIVO, OBLICI, staje } from './podaci.js'
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], B = document.body, V = B.dataset.v, S = B.dataset.strana, q = new URLSearchParams(location.search)
const el = (t, a = {}, ...d) => { const e = document.createElement(t); for (const k in a) k === 'tx' ? e.textContent = a[k] : e.setAttribute(k, a[k]); e.append(...d); return e }
const pisi = (k, t, r = document) => $$(`[data-s=${k}]`, r).forEach(e => { e.textContent = t })
const nsv = (r, t, a, tx) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) e.setAttribute(k, a[k]); if (tx != null) e.textContent = tx; r.append(e); return e }
const mojaK = () => location.search.includes('boja=') ? K.izAdrese(location.search).k : K.zapamcena() ? K.izAdrese(K.zapamcena()).k : { ...K.SEST[5] }
let tj = 0; export const javi = t => { let j = $('#javi'); if (!j) { j = el('div', { id: 'javi', role: 'status' }); B.append(j) } j.textContent = t; j.classList.add('da'); clearTimeout(tj); tj = setTimeout(() => j.classList.remove('da'), 3600) }

// ---------- slika bilo koje kuhinje iz istog 3D-a ----------
let t3 = null
const ucitaj3d = () => t3 ??= new Promise((ok, ne) => { const d = el('div', { class: 'iza', 'aria-hidden': 'true' }); d.inert = true; d.innerHTML = '<canvas id="platno"></canvas><svg><path id="kota"/></svg><button id="rucka" tabindex="-1"></button><span id="mjera"></span><span id="stanje"></span>'; B.dataset.samoSlike = '1'; B.append(d); document.addEventListener('spremno3d', () => ok(window.__t), { once: true }); document.addEventListener('bez3d', ne, { once: true }); import('./uzivo.js').catch(ne) })
let red = Promise.resolve()
const slika = (img, k, o = {}) => { const ok = img.parentElement; ok.classList.add('ceka'); return red = red.then(async () => {
  const c = { red: null }; for (const a of ['boja', 'ploca', 'obloga', 'rucka', 'slavina', 'zid', 'pod', 'led', 'ostrvo', 'W', 'red']) if (k[a] !== undefined) c[a] = k[a]
  try { const t = await ucitaj3d(); await new Promise(r => setTimeout(r, 30)); img.src = t.slikaj({ k: c, w: 1280, h: 720, n: matchMedia('(pointer:coarse)').matches ? 10 : 18, ...o }); await img.decode().catch(() => {}); ok.classList.remove('ceka'); return t.kotaSlike }
  catch { img.src = `slike/cijela-${k.boja}.webp`; ok.classList.remove('ceka'); ok.classList.add('priblizna'); return null } }) }

// ---------- klizači koje dijele stranice ----------
$$('[data-mijesaj]').forEach(i => { const o = i.closest('[data-dan-okvir]'), f = () => { const v = i.value / 100, s = 7 + v * 14; o.style.setProperty('--vece', v * v * (3 - 2 * v)); i.style.setProperty('--v', v); const t = `${Math.floor(s)}:${s % 1 >= .5 ? '30' : '00'}`; i.setAttribute('aria-valuetext', t); $$('[data-sat]', o).forEach(e => { e.textContent = t }); o.classList.toggle('uvece', v > .55) }; i.oninput = f; f() })
$$('[data-prije]').forEach(i => { const o = i.closest('[data-pp]'), f = () => o.style.setProperty('--p', i.value / 100); i.oninput = f; f() })
$$('[data-en]').forEach(b => { b.onclick = () => javi('Engleski tekst stiže u gradnji. Raspored ostaje isti.') })
$$('[data-kopiraj]').forEach(b => { b.onclick = async () => { const t = $(b.dataset.kopiraj); try { await navigator.clipboard.writeText(t.value ?? t.textContent); javi('Kopirano.') } catch { t.select?.(); javi('Označeno. Kopirajte sa Ctrl+C.') } } })

$$('[data-meni]').forEach(b => { const m = $('#meni'); b.onclick = () => m.showModal(); m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-zatvori],a')) m.close() }) })
// koraci posla: slika prati korak koji čitate
{ const L = $$('[data-prizor-k]'); if (L.length) { const io = new IntersectionObserver(x => x.forEach(e => { if (e.isIntersecting) $$('[data-prizor-s]').forEach(i => i.classList.toggle('da', i.dataset.prizorS === e.target.dataset.prizorK)) }), { rootMargin: '-45% 0px -45%' }); L.forEach(e => io.observe(e)) } }

// ---------- nastavite gdje ste stali ----------
if ($('[data-nastavi]') && K.zapamcena()) { const k = K.izAdrese(K.zapamcena()).k, n = $('[data-nastavi]'); n.hidden = false; pisi('nastavi', `${K.FRONT[k.boja].ime}, ${K.metar(k.W)}`, n); $('a', n).href = `${V}-kuhinja.html?${K.adresa(k)}`; $('button', n).onclick = () => { n.hidden = true } }

// ---------- kuhinje: filteri ----------
if (S === 'kuhinje') {
  const st = { nivo: '', oblik: '', do: 420 }, stavke = $$('[data-stavka]'), raz = $('[data-prazno]')
  const vel = $$('#velika img'); let ko = null // ista soba, kuhinja se mijenja
  const velika = async e => { if (!vel.length || !e || e === ko) return; ko = e; stavke.forEach(x => x.classList.toggle('sad', x === e)); const u = e.dataset.velika, i = new Image(); i.src = u; try { await i.decode() } catch { return } if (ko !== e) return; const d = vel.find(v => !v.classList.contains('da')) || vel[0], g = vel.find(v => v !== d); d.src = u; d.classList.add('da'); g.classList.remove('da') }
  stavke.forEach(e => { e.addEventListener('pointerenter', p => p.pointerType === 'mouse' && velika(e)); e.addEventListener('focusin', () => velika(e)) })
  const f = () => { let n = 0; stavke.forEach(e => { const d = (!st.nivo || e.dataset.nivo === st.nivo) && (!st.oblik || e.dataset.oblik === st.oblik) && +e.dataset.zid <= st.do; e.hidden = !d; n += d }); velika(stavke.find(e => !e.hidden)); pisi('broj', n === 1 ? '1 kuhinja' : n > 1 && n < 5 ? `${n} kuhinje` : `${n} kuhinja`); raz.hidden = n > 0; $$('button[data-f]').forEach(b => b.setAttribute('aria-pressed', st[b.dataset.f] === b.dataset.w)); pisi('do', K.metar(st.do / 100)); const r = $('input[data-f=do]'); r.style.setProperty('--v', (r.value - 270) / 150) }
  $$('button[data-f]').forEach(b => { b.onclick = () => { st[b.dataset.f] = b.dataset.w; f() } }); $('input[data-f=do]').oninput = e => { st.do = +e.target.value; f() }
  $$('[data-sve]').forEach(b => { b.onclick = () => { Object.assign(st, { nivo: '', oblik: '', do: 420 }); $('input[data-f=do]').value = 420; f() } }); f()
}
// tlocrt oblika kuhinje: glavni zid gore, ostalo prema obliku
export function oblik(svg, o, A = 360, D = 330, { otvori = [], voda, struja, mjere = false } = {}) {
  svg.textContent = ''; const w = svg.clientWidth || 160, h = svg.clientHeight || 120, r = mjere ? 46 : 5, m = Math.min((w - 2 * r) / A, (h - 2 * r) / D), X = (w - A * m) / 2, Y = (h - D * m) / 2; svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
  const kv = (x, y, a, b, c = 'el') => nsv(svg, 'rect', { x: X + x * m, y: Y + y * m, width: a * m, height: b * m, class: c }), s = 60, bo = Math.min(D - 90, 240)
  nsv(svg, 'rect', { x: X, y: Y, width: A * m, height: D * m, class: 'zid' }); kv(0, 0, A, s)
  if (o === 'L' || o === 'Mali L') kv(0, s, s, (o === 'L' ? bo : Math.min(bo, 150)) - s); if (o === 'U') { kv(0, s, s, bo - s); kv(A - s, s, s, bo - s) } if (o === 'paralelna' || o === 'Paralelna') kv(0, D - s, A, s); if (o === 'ostrvo' || o === 'Sa ostrvom') kv(A * .16, 175, A * .62, 90, 'el ostrvo')
  for (const t of otvori) { const n = t.zid === 'dolje' ? [t.x, D, t.x + t.s, D] : t.zid === 'lijevo' ? [0, t.x, 0, t.x + t.s] : [A, t.x, A, t.x + t.s]; nsv(svg, 'line', { x1: X + n[0] * m, y1: Y + n[1] * m, x2: X + n[2] * m, y2: Y + n[3] * m, class: t.t === 'vrata' ? 'rupa' : 'prozor' }); if (t.t === 'vrata') { const [a, b, c, d] = n, k = t.zid === 'dolje' ? [a, b - t.s] : t.zid === 'lijevo' ? [t.s, b] : [A - t.s, b]; nsv(svg, 'path', { d: `M${X + a * m},${Y + b * m}L${X + k[0] * m},${Y + k[1] * m}A${t.s * m},${t.s * m} 0 0 ${t.zid === 'lijevo' ? 1 : t.zid === 'dolje' ? 1 : 0} ${X + c * m},${Y + d * m}`, class: 'krilo' }) } }
  if (mjere) { const y = Y - 18, x = X - 18; nsv(svg, 'path', { d: `M${X},${y}H${X + A * m}M${X},${y - 5}v10M${X + A * m},${y - 5}v10M${x},${Y}V${Y + D * m}M${x - 5},${Y}h10M${x - 5},${Y + D * m}h10`, class: 'kota' }); nsv(svg, 'text', { x: X + A * m / 2, y: y - 8, class: 'mjt', 'text-anchor': 'middle' }, K.metar(A / 100)); nsv(svg, 'text', { x: x - 8, y: Y + D * m / 2, class: 'mjt', 'text-anchor': 'middle', transform: `rotate(-90 ${x - 8} ${Y + D * m / 2})` }, K.metar(D / 100)) }
  return { X, Y, m }
}
const oblici = () => $$('svg[data-oblik-crtez]').forEach(s => s.clientWidth && oblik(s, s.dataset.oblikCrtez, +s.dataset.a || 360, 330)); oblici(); new ResizeObserver(oblici).observe(B)

if (S === 'kako') { const c = () => $$('[data-nacrt]').forEach(s => s.clientWidth && K.izgledZida(s, K.puna(K.SEST[5]))); c(); new ResizeObserver(c).observe(B) }

// ---------- jedna kuhinja ----------
if (S === 'stranica') {
  const i = Math.max(0, K.SEST.findIndex(k => k.id === (q.get('k') || 'orah'))), k = K.SEST[i], p = K.puna(k), dalje = K.SEST[(i + 1) % 6], mala = k.W < 3
  document.title = `${k.ime} | Taman`; pisi('ime', k.ime); pisi('opis', k.opis); pisi('nivo', k.nivo); pisi('oblik', k.oblik); pisi('od', K.odCijene(k)); pisi('dalje', dalje.ime); $$('[data-dalje-k]').forEach(a => { a.href = `${V}-stranica.html?k=${dalje.id}` })
  $$('img[data-slika]').forEach(e => { const n = e.dataset.slika; e.src = n === 'prazno' ? `slike/p-prazno-${mala ? 'malo' : 'siroko'}.webp` : n === 'dalje' ? `slike/p-${dalje.id}-jutro.webp` : `slike/p-${k.id}-${n}.webp`; if (n === 'jutro') e.alt = `${k.ime}, ujutru` })
  $$('img[data-slab]').forEach(e => { const m = MATERIJALI.find(m => m.a === e.dataset.slab && m.v === p[e.dataset.slab]) || MATERIJALI.find(m => m.v === p[e.dataset.slab]); if (m) { e.src = `slike/uz-${m.id}.webp`; e.alt = m.ime } })
  K.ispuni(k); const c = () => { $$('[data-nacrt]').forEach(s => s.clientWidth && K.izgledZida(s, p)); $$('svg[data-oblik-k]').forEach(s => s.clientWidth && oblik(s, k.oblik, Math.round(k.W * 100), 330)) }; c(); new ResizeObserver(c).observe(B)
}

// ---------- materijali ----------
if (S === 'materijali') {
  const d = $('#uzorak'), pog = v => { $$('[data-prikaz]').forEach(b => b.setAttribute('aria-pressed', b.dataset.prikaz === v)); $$('[data-pogled-m]').forEach(e => { e.hidden = e.dataset.pogledM !== v }) }
  $$('[data-prikaz]').forEach(b => { b.onclick = () => pog(b.dataset.prikaz) })
  const nac = v => { $$('[data-kako]', d).forEach(b => b.setAttribute('aria-pressed', b.dataset.kako === v)); $$('[data-kadar]', d).forEach(e => e.classList.toggle('da', e.dataset.kadar === v)) }
  $$('[data-kako]').forEach(b => { b.onclick = () => nac(b.dataset.kako) })
  const otvori = id => { const m = MATERIJALI.find(m => m.id === id); if (!m) return; pisi('m-ime', m.ime, d); pisi('m-vrsta', m.vrsta, d); pisi('m-opis', m.opis, d); pisi('m-nivo', `${m.nivo}, ${NIVO[m.nivo]}`, d); $('[data-kadar=izbliza]', d).src = `slike/uz-${id}.webp`; $('[data-kadar=kuhinja]', d).src = `slike/${m.slika}.webp`; $('[data-kadar=ruka]', d).src = `slike/ruka-${id}.webp`; $$('[data-kadar]', d).forEach(e => { e.alt = `${m.ime}, ${{ izbliza: 'izbliza', kuhinja: 'na kuhinji', ruka: 'uzorak u ruci' }[e.dataset.kadar]}` }); const k = { ...mojaK(), [m.a]: m.v }; $('[data-dodaj]', d).href = `${V}-kuhinja.html?${K.adresa(k)}`; nac('izbliza'); if (!d.open) d.showModal() }
  $$('[data-m]').forEach(b => { b.onclick = () => otvori(b.dataset.m) }); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-zatvori]')) d.close() })
  $$('button[data-grupa]').forEach(b => { b.onclick = () => { $$('button[data-grupa]').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('[data-m-grupa]').forEach(e => { e.hidden = b.dataset.grupa && e.dataset.mGrupa !== b.dataset.grupa }) } }); pog(q.get('prikaz') || 'prostor'); if (q.get('m')) otvori(q.get('m'))
}

// ---------- četiri koraka ----------
if (S === 'koraci') {
  const POC = { n: 1, oblik: 'zid', A: 335, B: 300, H: 260, otvori: [{ t: 'vrata', zid: 'dolje', x: 30, s: 80 }, { t: 'prozor', zid: 'lijevo', x: 90, s: 140 }], klasa: 'srednja', masina: true, voda: 150, struja: 290 }
  let st = { ...POC }; try { st = { ...POC, ...JSON.parse(sessionStorage.getItem('koraci') || '{}') } } catch {} if (+q.get('zid') >= 150) { st.A = +q.get('zid'); st.n = 1 } if (q.get('korak')) st.n = +q.get('korak')
  const cuvaj = () => { try { sessionStorage.setItem('koraci', JSON.stringify(st)) } catch {} }, F = $('form[data-mjere]')
  const GR = { A: [150, 600, 'Zid može biti od 150 do 600 cm.'], B: [150, 600, 'Dubina može biti od 150 do 600 cm.'], H: [230, 300, 'Visina može biti od 230 do 300 cm.'] }, lose = () => Object.keys(GR).filter(k => !(st[k] >= GR[k][0] && st[k] <= GR[k][1]))
  let G = null, vuce = false
  const crtaj = () => { B.dataset.n = st.n
    $$('button[data-oblik]').forEach(b => { const o = b.dataset.oblik, r = staje(o, st.A, st.B); b.setAttribute('aria-checked', st.oblik === o); b.setAttribute('aria-disabled', !!r); $('[data-razlog]', b).textContent = r || ''; const s = $('svg', b); if (s.clientWidth) oblik(s, o, 360, 360) })
    $$('[data-korak]').forEach(e => { e.hidden = +e.dataset.korak !== st.n }); const s = $('#prostor'); if (s?.clientWidth) { G = oblik(s, st.oblik, Math.max(150, Math.min(600, st.A)), Math.max(150, Math.min(600, st.B)), { otvori: st.otvori, mjere: true }); const r = $('#ruc-a'); r.style.transform = `translate(${G.X + st.A * G.m}px,${G.Y - 18}px)`; r.setAttribute('aria-valuenow', st.A); r.setAttribute('aria-valuetext', K.metar(st.A / 100)) }
    const v = $('#zid-vs'); if (v?.clientWidth) { v.textContent = ''; const w = v.clientWidth, h = v.clientHeight, m = Math.min((w - 8) / st.A, (h - 40) / st.H), X = (w - st.A * m) / 2, Y = 8; v.setAttribute('viewBox', `0 0 ${w} ${h}`); v._x = [X, m]; nsv(v, 'rect', { x: X, y: Y, width: st.A * m, height: st.H * m, class: 'zid puni' }); nsv(v, 'line', { x1: X, x2: X + st.A * m, y1: Y + (st.H - 90) * m, y2: Y + (st.H - 90) * m, class: 'radna' }); for (const [n, x, y] of [['voda', st.voda, 55], ['struja', st.struja, 110]]) { const cx = X + x * m, cy = Y + (st.H - y) * m; nsv(v, 'line', { x1: cx, x2: cx, y1: cy, y2: Y + st.H * m, class: 'nit' }); nsv(v, 'circle', { cx, cy, r: 9, class: 'znak-' + n }); nsv(v, 'text', { x: cx, y: Y + st.H * m + 22, 'text-anchor': 'middle', class: 'mjt' }, `${n} ${x}`) } }
    const l = lose(); for (const k in GR) { const e = $(`[data-greska=${k}]`); if (e) { e.textContent = l.includes(k) ? GR[k][2] : ''; F[k].setAttribute('aria-invalid', l.includes(k)) } }
    const r = staje(st.oblik, st.A, st.B); pisi('ne-staje', !l.length && r ? `${OBLICI[st.oblik]} ovdje ne staje. ${r}` : ''); $$('[data-na-zid]').forEach(b => { b.hidden = l.length > 0 || !r || !!staje('zid', st.A, st.B) })
    $$('[data-idi]').forEach(b => { b.setAttribute('aria-current', +b.dataset.idi === st.n ? 'step' : 'false'); b.classList.toggle('proslo', +b.dataset.idi < st.n) }); $$('[data-nazad]').forEach(b => { b.style.visibility = st.n === 1 ? 'hidden' : '' }); $$('[data-dalje]').forEach(b => { b.hidden = st.n === 5; b.textContent = st.n === 4 ? 'Složite kuhinju' : 'Dalje' })
    pisi('sazetak-oblik', OBLICI[st.oblik]); pisi('sazetak-zid', `${K.metar(st.A / 100)} × ${K.metar(st.B / 100)}`); pisi('sazetak-oprema', K.KLASA[st.klasa].ime.toLowerCase() + ' klasa'); pisi('sazetak-voda', `voda na ${st.voda} cm`); cuvaj()
  }
  const otvoriLista = () => { const u = $('[data-otvori]'); u.replaceChildren(...st.otvori.map((o, i) => { const li = el('li'), iz = el('select', { 'aria-label': 'Zid' }); for (const [v, t] of [['lijevo', 'lijevi zid'], ['desno', 'desni zid'], ['dolje', 'zid naspram']]) iz.append(el('option', { value: v, tx: t })); iz.value = o.zid; iz.onchange = () => { o.zid = iz.value; crtaj() }
    const br = (n, t) => { const p = el('input', { inputmode: 'numeric', maxlength: 3, 'aria-label': `${o.t}, ${t} u centimetrima`, value: o[n] }); p.oninput = () => { const v = +p.value.replace(/\D/g, ''); const du = o.zid === 'dolje' ? st.A : st.B; o[n] = Math.max(n === 's' ? 40 : 0, Math.min(v, n === 's' ? du : du - o.s)); crtaj() }; return el('label', {}, el('span', { tx: t }), p, 'cm') }, uk = el('button', { type: 'button', class: 'veza', tx: 'Uklonite' }); uk.onclick = () => { st.otvori.splice(i, 1); otvoriLista(); crtaj() }; li.append(el('b', { tx: o.t === 'vrata' ? 'Vrata' : 'Prozor' }), iz, br('x', 'od ugla'), br('s', 'širina'), uk); return li })) }
  const vise = $$('[data-prijedlog]')
  const slozi = () => { // dva prijedloga, po istim pravilima i cjenovniku kao u konfiguratoru
    K.postaviKlasu(st.klasa); const W = Math.round(Math.min(420, Math.max(270, st.A)) / 5) * .05, R = K.raspored(W - 1.2); if (!st.masina) R.niz.forEach(e => { if (e.v === 'masina') e.v = 'vrata' }); const perm = (a) => a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r])), ostr = st.oblik === 'ostrvo'
    let naj = null; const sud = n => { let x = R.popuna; for (const e of n) { if (e.v === 'sudopera') return Math.round((x + e.s / 2) * 100); x += e.s } }
    for (const n of perm(R.niz)) { if (K.provjeri({ niz: n, ostrvo: true }).length) continue; const d = Math.abs(sud(n) - st.voda); if (!naj || d < naj.d) naj = { n, d } }
    const niz = naj.n; let jedna = false; const jeftin = niz.map(e => e.v !== 'ladice' ? e : jedna ? { v: 'vrata', s: e.s } : (jedna = true, e)); if (niz.filter(e => e.v === 'ladice').length < 2 && ostr) jeftin.forEach((e, i) => { if (e.v === 'ladice') jeftin[i] = { v: 'vrata', s: e.s } })
    const L = [{ ime: 'Povoljniji', k: { boja: 'kreda', ploca: 'hrast', obloga: 'plocice', rucka: 'crna', slavina: 'celik', ostrvo: ostr, W, red: jeftin } }, { ime: 'Sa više ladica', k: { boja: 'maslina', ploca: 'kamen', obloga: 'kamen', rucka: 'zlijeb', slavina: 'bronza', ostrvo: ostr, W, red: niz } }]
    const bocno = { L: Math.min(st.B - 90, 240) - 60, U: 2 * (Math.min(st.B - 90, 240) - 60), paralelna: st.A }[st.oblik] || 0, s = sud(niz), pom = []
    if (Math.abs(s - st.voda) > 2) pom.push(`Sudopera je ${Math.abs(s - st.voda)} cm ${s < st.voda ? 'lijevo' : 'desno'} od mjesta za vodu, jer se elementi rade u standardnim širinama.`); const re = Math.round((W - .9) * 100); if (Math.abs(re - st.struja) > 40) pom.push(`Utičnica za rernu ide ${Math.abs(re - st.struja)} cm ${re > st.struja ? 'desno' : 'lijevo'}, do visokog elementa.`); if (R.popuna > .004) pom.push(`Uz lijevi zid ide popuna od ${Math.round(R.popuna * 100)} cm.`); if (bocno) pom.push('Slika pokazuje glavni zid. Bočni dio je na tlocrtu i u cijeni.'); if (st.A > 420 || st.A < 270) pom.push(`Slika u ovom prototipu pokazuje zid od ${K.metar(W)}, a cijena je za taj zid.`)
    vise.forEach((e, i) => { const { ime, k } = L[i], p = K.puna(k), c = K.cijena(p, true), d = bocno / 100 * (K.FRONT[k.boja].el * .62 + K.PLOCA[k.ploca].m); pisi('p-ime', ime, e); pisi('p-cijena', `${K.broj(K.na50(c.od + d * .9))}–${K.broj(K.na50(c.do + d * 1.1))} €`, e); pisi('p-ladica', `${p.niz.filter(x => x.v === 'ladice').length * 2 + (ostr ? 8 : 0)}`, e); $('[data-p-spisak]', e).replaceChildren(...K.spisak(k).map(x => el('li', { tx: `${x.n} × ${x.ime.toLowerCase()} ${x.cm} cm` }))); $('[data-p-pomjereno]', e).replaceChildren(...(pom.length ? pom : ['Sve je ostalo gdje ste označili.']).map(t => el('li', { tx: t }))); $('a[data-otvori-k]', e).href = `${V}-kuhinja.html?${K.adresa(k)}`; const n = $('svg[data-p-nacrt]', e); if (n?.clientWidth) K.izgledZida(n, p); slika($('img', e), k) })
  }
  const idi = n => { if (n > 2 && (lose().length || staje(st.oblik, st.A, st.B))) { st.n = lose().length ? 2 : staje(st.oblik, st.A, st.B) ? 2 : n; crtaj(); const l = lose()[0]; if (l) F[l].focus(); return } st.n = n; crtaj(); if (n >= 3) ucitaj3d().catch(() => {}); if (n === 5) slozi(); scrollTo({ top: 0 }); const h = $(`[data-korak="${n}"] h2`); h?.focus({ preventScroll: true }) }
  $$('button[data-oblik]').forEach(b => { b.onclick = () => { if (b.getAttribute('aria-disabled') === 'true') return javi($('[data-razlog]', b).textContent); st.oblik = b.dataset.oblik; crtaj() } }); $$('[data-na-zid]').forEach(b => { b.onclick = () => { st.oblik = 'zid'; crtaj() } })
  $$('[data-dalje]').forEach(b => { b.onclick = () => idi(st.n + 1) }); $$('[data-nazad]').forEach(b => { b.onclick = () => idi(st.n - 1) }); $$('[data-idi]').forEach(b => { b.onclick = () => idi(+b.dataset.idi) })
  for (const k in GR) { F[k].value = st[k]; F[k].oninput = () => { F[k].value = F[k].value.replace(/\D/g, ''); st[k] = +F[k].value; st.voda = Math.min(st.voda, st.A - 30); st.struja = Math.min(st.struja, st.A - 10); crtaj() } } F.onsubmit = e => { e.preventDefault(); idi(3) }
  $('[data-tipicno]').onclick = () => { Object.assign(st, { A: 330, B: 300, H: 260 }); for (const k in GR) F[k].value = st[k]; crtaj(); javi('Unijeli smo mjere tipičnog stana. Možete ih promijeniti kad god hoćete.') }
  $$('[data-dodaj-o]').forEach(b => { b.onclick = () => { st.otvori.push(b.dataset.dodajO === 'vrata' ? { t: 'vrata', zid: 'desno', x: 200, s: 80 } : { t: 'prozor', zid: 'dolje', x: 120, s: 120 }); otvoriLista(); crtaj() } })
  const ruc = $('#ruc-a'), stavi = v => { st.A = Math.round(Math.min(600, Math.max(150, v)) / 5) * 5; F.A.value = st.A; crtaj() }; let m0 = 0, x0 = 0, a0 = 0
  ruc.onpointerdown = e => { vuce = true; m0 = G.m; x0 = e.clientX; a0 = st.A; ruc.setPointerCapture(e.pointerId); e.preventDefault(); ruc.focus({ preventScroll: true }) }; ruc.onpointermove = e => { if (vuce) stavi(a0 + (e.clientX - x0) * 1.6 / m0) }; ruc.onpointerup = ruc.onpointercancel = () => { vuce = false }; ruc.onkeydown = e => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); stavi(st.A + d) } }
  $$('[data-klasa-k]').forEach(b => { const o = () => $$('[data-klasa-k]').forEach(x => x.setAttribute('aria-checked', x.dataset.klasaK === st.klasa)); b.onclick = () => { st.klasa = b.dataset.klasaK; o(); crtaj() }; o() }); $$('input[data-opr]').forEach(i => { i.checked = st[i.dataset.opr]; i.onchange = () => { st[i.dataset.opr] = i.checked; cuvaj() } })
  let sta = 'voda'; const staBira = v => { sta = v; $$('[data-sta]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sta === v)) }; $$('[data-sta]').forEach(b => { b.onclick = () => staBira(b.dataset.sta) }); staBira('voda'); const rasp = () => $$('input[data-vs]').forEach(i => { i.max = st.A; i.value = st[i.dataset.vs] }); $$('input[data-vs]').forEach(i => { i.oninput = () => { st[i.dataset.vs] = +i.value; crtaj() } })
  $('#zid-vs').onclick = e => { const v = $('#zid-vs'), [X, m] = v._x; st[sta] = Math.round(Math.min(st.A, Math.max(0, (e.clientX - v.getBoundingClientRect().left - X) / m)) / 5) * 5; crtaj(); rasp(); staBira(sta === 'voda' ? 'struja' : 'voda') }
  otvoriLista(); idi(st.n); rasp(); new ResizeObserver(() => { crtaj(); rasp() }).observe(B)
}

// ---------- moja kuhinja ----------
if (S === 'moja') {
  const k = mojaK(), sa = $('[data-sa-uredjajima]'), veza = new URL(`${V}-kuhinja.html?${K.adresa(k)}`, location.href).href; K.zapamti(k); K.ispuni(k); if (sa) sa.onchange = () => K.ispuni(k, sa.checked)
  $('#veza').value = veza; import('./qr.js').then(({ qr }) => { $('#qr').innerHTML = qr(veza) }); const p = K.puna(k), c = () => { $$('[data-nacrt]').forEach(s => s.clientWidth && K.izgledZida(s, p)); $$('[data-tlocrt]').forEach(s => s.clientWidth && K.tlocrt(s, p)) }; c(); new ResizeObserver(c).observe(B)
  slika($('img[data-moja=jutro]'), k, { w: 1600, h: 900 }).then(() => slika($('img[data-moja=vece]'), k, { w: 1600, h: 900, noc: 1 }))
  const t = $('[data-termini]'); if (t) { const D = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'], d = new Date(); d.setDate(d.getDate() + 2); let n = 0; while (n < 4) { if (d.getDay()) { const b = el('button', { type: 'button', role: 'radio', 'aria-checked': n === 1 }, el('b', { tx: D[d.getDay()] }), el('span', { tx: `${d.getDate()}. ${d.getMonth() + 1}. u ${['9', '12', '16', '10'][n]}h` })); b.onclick = () => { $$('button', t).forEach(x => x.setAttribute('aria-checked', x === b)); pisi('termin', b.textContent.replace(/(\D)(\d)/, '$1, $2')) }; t.append(b); if (n === 1) pisi('termin', `${D[d.getDay()]}, ${d.getDate()}. ${d.getMonth() + 1}. u 12h`); n++ } d.setDate(d.getDate() + 1) } }
  $$('[data-posalji]').forEach(b => { b.onclick = () => { $('[data-poslato]').hidden = false; $('[data-poslato]').focus() } })
}

// ---------- nacrt za štampu ----------
if (S === 'nacrt') {
  const k = mojaK(), p = K.puna(k); K.ispuni(k); pisi('datum', new Date().toLocaleDateString('sr-Latn-ME')); const c = () => { $$('[data-nacrt]').forEach(s => K.izgledZida(s, p, { vrh: 40 })); $$('[data-tlocrt]').forEach(s => K.tlocrt(s, p)) }; c(); addEventListener('beforeprint', c); addEventListener('resize', c)
  slika($('img[data-moja=jutro]'), k, { w: 1600, h: 900 }).then(async t => { const g = $('img[data-moja=mjere]'), m = await slika(g, k, { w: 1600, h: 900, kamera: [[2.45, 1.36, 7.0], [1.98, 1.20, .4], 34] }); const s = $('#mjere-3d'); if (!m) { s.remove(); return } const [a, b, d, e] = m.map(([x, y]) => [x * 1600, y * 900]); nsv(s, 'path', { d: `M${a}L${b}M${d}L${e}`, class: 'kota' }); for (const [t, x, y] of [[K.metar(k.W), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 14], ['2,43 m', d[0] + 58, (d[1] + e[1]) / 2]]) nsv(s, 'text', { x, y, class: 'mjt', 'text-anchor': 'middle' }, t) }).then(() => B.classList.add('slike-spremne')); $$('[data-stampaj]').forEach(b => { b.onclick = () => print() })
}

// ---------- poređenje dvije verzije ----------
if (S === 'uporedi') {
  const iz = t => K.izAdrese(t.includes('?') ? t.slice(t.indexOf('?')) : t).k, prva = q.get('a') ? iz(q.get('a')) : mojaK(); let druga = q.get('b') ? iz(q.get('b')) : prva.boja === 'maslina' ? { ...prva, boja: 'orah' } : { ...prva, boja: 'maslina', obloga: 'plocice', ostrvo: false }
  const cr = () => { const P = [prva, druga].map(K.puna), c = P.map(x => K.cijena(x)); $$('[data-verzija]').forEach((e, i) => { pisi('v-cijena', K.raspon(c[i]), e); pisi('v-ime', `${K.FRONT[P[i].boja].ime}, ${K.metar(P[i].W)}`, e); $('a[data-otvori-k]', e).href = `${V}-kuhinja.html?${K.adresa([prva, druga][i])}`; slika($('img', e), [prva, druga][i]) })
    const r = ['W', 'boja', 'rucka', 'ploca', 'obloga', 'ostrvo', 'slavina', 'led', 'zid', 'pod'].map(a => [K.NAZIV[a], K.vrijednost(P[0], a), K.vrijednost(P[1], a)]).filter(x => x[1] !== x[2]), n = P.map(x => x.niz.map(e => `${K.IME_EL[e.v].toLowerCase()} ${Math.round(e.s * 100)}`).join(', ')); if (n[0] !== n[1]) r.push(['Donji red', ...n])
    $('[data-razlika-tabela]').replaceChildren(...r.map(x => el('tr', {}, el('th', { scope: 'row', tx: x[0] }), el('td', { tx: x[1] }), el('td', { tx: x[2] })))); const d = K.na50(c[1].uk - c[0].uk); pisi('razlika', d ? `Druga verzija je ${K.broj(Math.abs(d))} € ${d < 0 ? 'povoljnija' : 'skuplja'}.` : 'Cijena je ista.'); $('[data-iste]').hidden = r.length > 0 }
  $('form').onsubmit = e => { e.preventDefault(); const i = e.target.link, g = $('[data-greska=link]'); if (!/boja=/.test(i.value)) { g.textContent = 'Ovo nije link kuhinje. Kopirajte cijelu adresu koju ste dobili.'; i.setAttribute('aria-invalid', true); i.focus(); return } g.textContent = ''; i.removeAttribute('aria-invalid'); druga = iz(i.value); cr() }; cr()
}

// ---------- nova kuhinja na fotografiji ----------
if (S === 'fotografija') {
  const sta = v => { $$('[data-stanje]').forEach(e => { e.hidden = e.dataset.stanje !== v }); const h = $(`[data-stanje=${v}] h2`); h?.focus({ preventScroll: true }) }, sag = $('#saglasnost'), pravi = $('[data-napravi]'); let ost = 2, t = 0
  sag.onchange = () => { pravi.disabled = !sag.checked }; pravi.disabled = true
  $('#foto').onchange = e => { const f = e.target.files[0]; if (!f) return; const g = $('[data-greska=foto]'); if (!/image\/(jpeg|png|webp|heic)/.test(f.type)) { g.textContent = 'Ovaj format ne radi. Pošaljite JPG, PNG, WEBP ili HEIC.'; return } if (f.size > 15e6) { g.textContent = 'Fotografija je veća od 15 MB. Smanjite je ili napravite novu.'; return } g.textContent = 'U prototipu se koristi fotografija iz primjera. Vaša nije poslata nigdje.' }
  pravi.onclick = () => { sta('pravi'); clearTimeout(t); t = setTimeout(() => { ost--; pisi('ostalo', ost ? 'Danas imate još 1 sliku.' : 'Iskoristili ste obje slike za danas.'); sta('gotovo') }, 2600) }; $$('[data-ponovo]').forEach(b => { b.onclick = () => sta(ost > 0 ? 'izbor' : 'limit') }); $$('[data-odustani]').forEach(b => { b.onclick = () => { clearTimeout(t); sta('izbor') } })
  const k = K.puna(mojaK()); $('#zahtjev').value = `Na priloženoj fotografiji zamijeni staru kuhinju novom, a sobu, prozor i pod ostavi iste. Nova kuhinja: dužina ${K.metar(k.W)}, frontovi ${K.FRONT[k.boja].ime.toLowerCase()} (${K.FRONT[k.boja].vrsta}), ${K.RUCKA[k.rucka].ime.toLowerCase()}, radna ploča ${K.PLOCA[k.ploca].ime.toLowerCase()}, zidna obloga ${K.OBLOGA[k.obloga].ime.toLowerCase()}${k.led === false ? '' : ', LED svjetlo ispod visećih elemenata'}${k.ostrvo ? ', sa kuhinjskim ostrvom' : ', bez ostrva'}. Koristi i priloženu sliku kuhinje kao uzor.`
  sta(q.get('stanje') || 'izbor'); if ($('[data-stanje=limit] img')) slika($('[data-stanje=limit] img'), k)
}
if (!B.classList.contains('spremno') && !$('#platno')) B.classList.add('spremno')
