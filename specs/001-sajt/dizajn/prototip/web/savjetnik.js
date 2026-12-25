// Savjetnik u prototipu: razgovor je isti kao u gradnji, ali odgovara spisak pravila, ne AI.
// Prijedlog uvijek čine samo stavke iz kataloga, a cijenu računa isti cjenovnik.
import * as K from './kuhinja.js'
const ima = (t, ...r) => r.some(x => t.includes(x))
export function odgovori(tekst, k) {
  const t = tekst.toLowerCase()
  if (ima(t, 'utičnic', 'uticnic', 'struj', 'gas', 'osigura', 'kabl', 'cijev', 'cjev')) return { tekst: 'Za struju, vodu i gas treba ovlašćen majstor. U nacrtu ćete dobiti tačna mjesta koja mu pokažete.' }
  const n = { ...k, red: null }, r = []
  if (ima(t, 'jeftin', 'povoljn', 'štedi', 'budžet', 'budzet', 'manje para')) { Object.assign(n, { boja: 'kreda', ploca: 'hrast', obloga: 'plocice', rucka: 'crna' }); r.push('Kreda i ploča u dekoru hrasta najviše spuštaju cijenu, a izgledaju mirno.') }
  if (ima(t, 'djec', 'dijete', 'otis', 'čisti', 'cisti', 'održava', 'odrzava')) { Object.assign(n, { boja: n.boja === 'kreda' ? 'kreda' : 'maslina', ploca: n.ploca === 'hrast' ? 'hrast' : 'kamen', rucka: 'crna' }); r.push('Mat front slabije pokazuje otiske, a ručka čuva ivicu od prljavih ruku.') }
  if (ima(t, 'topl', 'drvo', 'drven', 'prirod')) { Object.assign(n, { boja: 'hrast', ploca: 'travertin', obloga: 'travertin', rucka: 'zlijeb' }); r.push('Hrast i travertin daju toplinu, a prostor ostaje svijetao.') }
  if (ima(t, 'tamn', 'crn', 'elegant')) { Object.assign(n, { boja: 'tamna', ploca: 'tamni', obloga: 'tamni', led: true }); r.push('Tamni fronti traže svjetlo ispod visećih, pa ostaje uključeno.') }
  if (ima(t, 'svijetl', 'mal', 'već', 'vec', 'prostran')) { Object.assign(n, { boja: n.boja === 'tamna' ? 'hrast' : ima(t, 'mal') ? 'kreda' : n.boja, obloga: 'kamen', zid: 'bijela' }); r.push('Svijetle površine vraćaju više dnevnog svjetla, pa zid djeluje duži.') }
  if (ima(t, 'bez ostrva', 'usk', 'tijesn')) { n.ostrvo = false; r.push('Bez ostrva dobijate slobodan prolaz ispred kuhinje.') }
  if (!r.length) return { tekst: 'Mogu da pomognem oko kuhinje: materijala, rasporeda i cijene. Napišite, na primjer, za koga je kuhinja ili kakav dojam želite.' }
  const p = K.puna(n); if (K.adresa(p) === K.adresa(K.puna({ ...k, red: null }))) return { tekst: 'Vaša kuhinja već ima to što tražite. Napišite šta vam još smeta.' }
  const d = K.na50(K.cijena(p).uk - K.cijena(K.puna(k)).uk), sta = ['boja', 'ploca', 'obloga', 'rucka'].filter(a => p[a] !== k[a]).map(a => K.vrijednost(p, a)); if (p.ostrvo !== k.ostrvo) sta.push(K.vrijednost(p, 'ostrvo'))
  return { tekst: r.join(' '), k: p, sta: sta.join(', '), cijena: K.raspon(K.cijena(p)), razlika: d }
}
export function pokreni() {
  const D = document.querySelector('#savjet'); if (!D) return
  const L = D.querySelector('[data-poruke]'), F = D.querySelector('form'), ost = D.querySelector('[data-ostalo-poruka]'), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e }; let n = 10
  document.querySelectorAll('[data-savjet]').forEach(b => { b.onclick = () => { D.hidden = !D.hidden; b.setAttribute('aria-expanded', !D.hidden); if (!D.hidden) F.poruka.focus() } }); const zatvori = () => { D.hidden = true; const b = document.querySelector('[data-savjet]'); b.setAttribute('aria-expanded', false); b.focus() }
  D.querySelector('[data-zatvori]').onclick = zatvori; D.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); zatvori() } })
  const salji = t => { t = t.trim(); if (!t || !window.__t) return; L.append(el('p', 'mp', t)); F.poruka.value = ''
    if (n < 1) { const o = el('div', 'odg'); o.append(el('p', '', 'Za danas ste potrošili svih 10 poruka. Sutra možete ponovo.')); const a = el('a', 'veza', 'Složite kuhinju u četiri koraka'); a.href = document.querySelector('[data-koraci-veza]').getAttribute('href'); o.append(a); L.append(o); L.scrollTop = 1e6; return }
    n--; ost.textContent = n === 1 ? 'još 1 poruka danas' : `još ${n} poruka danas`; const o = odgovori(t, { ...window.__t.stanje }), d = el('div', 'odg'); d.append(el('p', '', o.tekst))
    if (o.k) { d.append(el('b', '', o.sta), el('p', 'c', `${o.cijena}${o.razlika ? `, ${K.iznos(o.razlika)}` : ''}`)); const b = el('button', 'dug', 'Primijenite'); b.type = 'button'; b.onclick = () => { const { niz, popuna, ...k } = o.k; window.__t.primijeni(k); b.disabled = true; b.textContent = 'Primijenjeno' }; d.append(b) } L.append(d); L.scrollTop = 1e6 }
  F.onsubmit = e => { e.preventDefault(); salji(F.poruka.value) }; D.querySelectorAll('[data-primjer]').forEach(b => { b.onclick = () => salji(b.textContent) })
}
