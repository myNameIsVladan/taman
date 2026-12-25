// Uvod: jedno platno preko cijelog ekrana. Skrol vodi kroz pet kadrova; samo se konac odapinje sam, po vremenu.
const $ = s => document.querySelector(s), P = $('#platno'), X = P.getContext('2d', { alpha: false }), KREDA = '#2B50C8'
const SEK = $('[data-uvod]'), PISMO = getComputedStyle(document.body).fontFamily, uspravno = P.clientHeight > P.clientWidth * 1.05, mirno = matchMedia('(prefers-reduced-motion:reduce)').matches, q = new URLSearchParams(location.search), nacin = (q.get('nacin') || document.body.dataset.nacin) === 'b' ? 'b' : 'a'
const f = (n) => `uvod/${uspravno ? 'telefon' : 'siroko'}-${n}${nacin === 'b' && n !== 'prazno' && n !== 'zidna' ? '-b' : ''}.webp`
const st = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a))), gl = t => t * t * (3 - 2 * t), van = t => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t
let G, S = {}, W = 1, H = 1, sk = 1, ox = 0, oy = 0, sw = 1, sh = 1, p = 0, ciljP = 0, t0 = 0, prah = []

const slika = u => new Promise((ok, ne) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = ne; i.src = u })
function velicina() { if (!G) return; const d = Math.min(devicePixelRatio, 2); W = P.clientWidth; H = P.clientHeight; P.width = W * d; P.height = H * d; X.setTransform(d, 0, 0, d, 0, 0); X.imageSmoothingQuality = 'high'; const om = G.omjer; sw = Math.max(W, H * om); sh = sw / om; ox = (W - sw) * (uspravno ? .5 : .42); oy = (H - sh) / 2; tekst(); crtaj() }

// zum oko tačke u slici (0..1)
let z = 1, cx = .5, cy = .5
const T = ([x, y]) => { const a = ox + x * sw, b = oy + y * sh, u = ox + cx * sw, v = oy + cy * sh; return [u + (a - u) * z, v + (b - v) * z] }
const pl = (i, a = 1, dy = 0) => { if (!i || a <= 0) return; const [x, y] = T([0, 0]); X.globalAlpha = a; X.drawImage(i, x, y + dy, sw * z, sh * z); X.globalAlpha = 1 }
const put = tt => { X.beginPath(); tt.forEach((t, i) => { const [x, y] = T(t); i ? X.lineTo(x, y) : X.moveTo(x, y) }); X.closePath() }
const L = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)]

function linija(k, a = 1, debljina = 3) { // k: 0..1 trajanje odapinjanja
  const [A, B] = G.linija, n = 90; X.globalAlpha = a; X.strokeStyle = KREDA; X.lineCap = 'round'; X.lineWidth = debljina; X.beginPath()
  const amp = k < 1 ? H * .035 : 0; for (let i = 0; i <= n; i++) { const u = i / n; let d = 0; if (k < .42) { const j = van(k / .42); d = -amp * j * (u < .42 ? u / .42 : (1 - u) / .58) } else if (k < 1) { const j = (k - .42) / .58; d = -amp * Math.exp(-j * 6) * Math.cos(j * 46) * Math.sin(Math.PI * u) } const [x, y] = T(L(A, B, u)); i ? X.lineTo(x, y + d) : X.moveTo(x, y + d) } X.stroke()
  // kreda: zrno po ivici linije
  if (k >= .42) { X.fillStyle = KREDA; const r = Math.min(1, (k - .42) / .2); for (const m of prah) { const [x, y] = T(L(A, B, m.u)); X.globalAlpha = a * m.a * r; X.fillRect(x, y + m.d * 5, m.s, m.s) } }
  X.globalAlpha = 1
}
function pahulje(k) { if (k < .42 || k >= 1.9) return; const j = (k - .42); X.fillStyle = KREDA; for (const m of prah) { if (m.i % 3) continue; const [x, y] = T(L(G.linija[0], G.linija[1], m.u)); X.globalAlpha = Math.max(0, .5 * m.a * (1 - j / 1.4)); X.fillRect(x + m.vx * j * 60, y + m.d * 10 + (m.vy * j + .55 * j * j) * 70, m.s * 1.3, m.s * 1.3) } X.globalAlpha = 1 }

function crtaj() {
  if (!G || !S.prazno) return
  const kon = t0 ? Math.min(2, (performance.now() - t0) / 900) : 0
  const crt = st(.10, .30, p), izb = gl(st(.27, .37, p)), pun = st(.34, .52, p), det = st(.55, .62, p), det2 = st(.68, .75, p), vec = p >= .68, jut = gl(st(.86, .955, p))
  z = 1; cx = .62; cy = .5
  if (p < .60) z = mix(1, 1.10, gl(st(.12, .55, p))); else if (vec) z = mix(1.10, 1, gl(st(.80, 1, p)))
  if (uspravno) { cx = .5; z = 1 + (z - 1) * .5 }
  if (!vec || det2 < 1) {
    pl(S.prazno)
    // crtež: prvo ravno na zidu, pa izađe na pravu dubinu
    const kota = st(.02, .07, p) * (1 - st(.30, .36, p))
    if (pun < 1 || det < 1) {
      if (pun > 0 && S.zidna) { // materijal puni crtež od poda naviše, element po element
        G.redom.forEach((e, i) => { const k = van(st(e.od, e.od + .34, pun)); if (k <= 0) return; X.save(); put([e.t[0], e.t[1], L(e.t[1], e.t[2], k), L(e.t[0], e.t[3], k)]); X.clip(); pl(S.zidna); X.restore() })
        const pk = st(.52, .80, pun); if (pk > 0) { const u = G.ploca.prednja, dy = -H * .06 * (1 - van(pk)) ; X.save(); X.globalAlpha = 1; put(G.plocaCijela); const pomak = dy; X.translate(0, pomak); X.clip(); pl(S.zidna, Math.min(1, pk * 3)); X.restore() }
        pl(S.zidna, gl(st(.82, 1, pun)))
      }
      if (crt > 0 && pun < .98) { X.strokeStyle = KREDA; X.lineWidth = 1.6; X.lineJoin = 'round'
        G.crtez.forEach((e, i) => { const k = st(e.r * .62, e.r * .62 + .38, crt); if (k <= 0) return; const R = e.n.map((t, j) => L(t, e.t[j], izb)), D = R.map((t, j) => { const a = T(t), b = T(R[(j + 1) % 4]); return Math.hypot(b[0] - a[0], b[1] - a[1]) }), uk = D.reduce((a, b) => a + b); X.globalAlpha = 1 - st(e.gas, e.gas + .16, pun); if (X.globalAlpha <= 0) return; X.setLineDash([uk * gl(k), uk]); put(R); X.stroke() }); X.setLineDash([]); X.globalAlpha = 1 }
    }
    linija(kon, 1 - st(.86, 1, pun), uspravno ? 2.4 : 3.2); pahulje(kon)
    if (kota > 0 && kon >= 1) mjere(kota, crt)
  }
  // plava linija prelazi preko ekrana i otvara sljedeći kadar
  if (det > 0 && !(vec && det2 >= 1)) { const y = H * (1 - gl(det)); X.save(); X.beginPath(); X.rect(0, y, W, H - y); X.clip(); detalj(); X.restore(); if (det < 1) prelaz(y) }
  if (vec) {
    const pot = gl(st(0, .34, det2)), otv = gl(st(.30, 1, det2)), pal = st(.45, 1, det2), gasi = st(.75, .80, p), y = T(G.led[0])[1], g = y * (1 - otv), d = y + (H - y) * otv
    if (otv > 0) { X.save(); X.beginPath(); X.rect(0, g, W, d - g); X.clip(); pl(S.vece); pl(S.jutro, jut); X.restore() }
    if (gasi < 1) { const a = mix(0, T(G.led[0])[0], gl(pal)), b = mix(W, T(G.led[1])[0], gl(pal)); X.save(); X.globalAlpha = 1 - gasi; X.lineCap = 'butt'; X.shadowColor = 'rgba(255,214,150,.9)'; X.shadowBlur = 26 * pal; X.strokeStyle = boja(pal); X.lineWidth = mix(4, 3, pal); X.beginPath(); X.moveTo(a, y); X.lineTo(mix(a, b, pot), y); X.stroke(); X.restore() }
  }
}
const boja = t => { const k = [[43, 80, 200], [255, 236, 204]]; return `rgb(${k[0].map((v, i) => Math.round(mix(v, k[1][i], gl(t)))).join(',')})` }
const prelaz = y => { X.fillStyle = KREDA; X.fillRect(0, y - 2, W, 4) }
function detalj() { const i = S.detalj; if (!i) return; const k = Math.max(W / i.width, H / i.height) * mix(1.09, 1.0, st(.56, .74, p)), w = i.width * k, h = i.height * k; X.drawImage(i, (W - w) * (uspravno ? .62 : .5), (H - h) / 2, w, h) }
function mjere(a, crt) {
  X.globalAlpha = a; X.strokeStyle = X.fillStyle = KREDA; X.lineWidth = 1.4; const [A, B] = G.kota.map(T), v = uspravno ? 13 : 16; X.beginPath(); X.moveTo(...A); X.lineTo(...B); for (const [x, y] of [A, B]) { X.moveTo(x, y - 7); X.lineTo(x, y + 7) } X.stroke()
  X.font = `600 ${v}px ${PISMO}`; X.textAlign = 'center'; X.textBaseline = 'alphabetic'; X.fillText('4,20 m', (A[0] + B[0]) / 2, A[1] - 9)
  if (crt > .35) { X.globalAlpha = a * st(.35, .7, crt); X.font = `600 ${v - 3}px ${PISMO}`; for (const s of G.sirine) { const [a1, b1] = s.t.map(T); X.fillText(s.cm, (a1[0] + b1[0]) / 2, a1[1] + v + 5) } } X.globalAlpha = 1
}

const red = [...document.querySelectorAll('[data-od]')].map(e => ({ e, od: +e.dataset.od, do: +e.dataset.do }))
function tekst() { for (const r of red) { const u = r.od <= 0 ? 1 : st(r.od, r.od + .025, p), i = r.do >= 1 ? 0 : st(r.do - .025, r.do, p), a = Math.min(u, 1 - i); r.e.style.opacity = a; r.e.style.transform = mirno ? '' : `translateY(${(1 - u) * 14 - i * 10}px)`; r.e.style.visibility = a <= 0 ? 'hidden' : 'visible' } document.body.classList.toggle('noc', (p > .715 && p < .905) || (uspravno && !('okvir' in document.body.dataset) && p > .60 && p < .74)); document.dispatchEvent(new CustomEvent('uvod', { detail: p })) }

function mjeriSkrol() { if (SEK) { const v = SEK.offsetHeight - innerHeight; ciljP = v > 0 ? Math.min(1, Math.max(0, -SEK.getBoundingClientRect().top / v)) : 1; return } const h = document.documentElement.scrollHeight - innerHeight; ciljP = h > 0 ? Math.min(1, Math.max(0, scrollY / h)) : 0 }
let radi = false; const kreni = () => { if (!radi && G) { radi = true; requestAnimationFrame(korak) } }
function korak() { p += (ciljP - p) * (mirno ? 1 : .16); if (Math.abs(ciljP - p) < .0002) p = ciljP; tekst(); crtaj(); if (p !== ciljP || (t0 && performance.now() - t0 < 1900)) requestAnimationFrame(korak); else radi = false }
addEventListener('scroll', () => { mjeriSkrol(); kreni() }, { passive: true }); addEventListener('resize', () => { velicina(); mjeriSkrol(); kreni() })

;(async () => {
  let sj = 7; const r = () => (sj = sj * 16807 % 2147483647) / 2147483647; prah = Array.from({ length: 420 }, (_, i) => ({ i, u: r(), d: (r() + r() - 1) * (r() < .3 ? 2.2 : .8), a: .15 + r() * .6, s: .7 + r() * 1.3, vx: r() - .5, vy: r() * .3 }))
  const [g, a] = await Promise.all([fetch(`uvod/${uspravno ? 'telefon' : 'siroko'}.json`).then(r => r.json()), slika(f('prazno'))]); G = g; S.prazno = a
  const xs = o => (o.t[0][0] + o.t[1][0]) / 2, donji = G.frontovi.filter(e => e.t[0][1] > .5 && !/^[EG]2$/.test(e.id)), svi = [...G.frontovi, { id: 'rerna', ...G.rerna }].map(e => ({ id: e.id, t: e.t, n: e.naZidu }))
  const lijevo = Math.min(...svi.map(e => e.t[0][0])), desno = Math.max(...svi.map(e => e.t[1][0])), dno = Math.max(...svi.map(e => e.t[0][1])), vrh = Math.min(...svi.map(e => e.t[3][1]))
  const lijevo0 = Math.min(...svi.map(e => e.n[0][0])), desno0 = Math.max(...svi.map(e => e.n[1][0])), vrh0 = Math.min(...svi.map(e => e.n[3][1]))
  G.redom = svi.map(e => { const x = st(lijevo, desno, xs(e)), y = st(dno, vrh, e.t[0][1]); return { ...e, od: y * .42 + x * .16 } }); G.crtez = G.redom.map(e => ({ ...e, r: st(lijevo, desno, xs(e)) * .7 + st(dno, vrh, e.t[0][1]) * .3, gas: e.od + .18 }))
  G.kota = [[lijevo0, vrh0 - .03], [desno0, vrh0 - .03]]; const gornji = svi.filter(e => /^[a-d]\d?$/.test(e.id)); G.led = [[Math.min(...gornji.map(e => e.t[0][0])), Math.max(...gornji.map(e => e.t[0][1]))], [Math.max(...gornji.map(e => e.t[1][0])), Math.max(...gornji.map(e => e.t[0][1]))]]
  G.plocaCijela = G.ploca.prednja.slice(0, 2).concat([G.ploca.naZidu[2], G.ploca.naZidu[3]])
  document.body.classList.add('spremno'); velicina(); mjeriSkrol(); p = ciljP; t0 = mirno ? performance.now() - 5000 : performance.now() + 350; if (!mirno) t0 = performance.now(); kreni()
  for (const n of ['zidna', 'detalj', 'vece', 'jutro']) { S[n] = await slika(n === 'detalj' ? `uvod/detalj${nacin === 'b' ? '-b' : ''}.webp` : f(n)).catch(() => null); kreni() }
  window.__u = { G, S, skoci: v => { ciljP = p = v; tekst(); crtaj() } }
})()
