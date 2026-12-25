// Mali linijski crteži uz izbore koji nemaju uzorak površine.
const okvir = '<rect width="60" height="40" fill="#dcd8cf"/>'
const boja: Record<string, string> = { zlijeb: '#1d1a18', crna: '#1d1a18', mesing: '#a17c45' }
const slavina: Record<string, string> = { bronza: '#8f6b42', crna: '#211f1d', celik: '#8d9194' }
const l = (d: string, s = '#1d1a18', w = 1.6, jos = '') =>
  `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"${jos}/>`

const crtici: Record<string, (id: string) => string> = {
  front: (id) =>
    okvir +
    ({
      ravni: l('M30 0v40', '#8f8a80', 1),
      ramovani: l('M30 0v40', '#8f8a80', 1) + l('M5 5h20v30H5zM35 5h20v30H35z', '#8f8a80', 1.4),
      rebrasti: l(Array.from({ length: 14 }, (_, i) => `M${4 + i * 4} 0v40`).join(''), '#a49f94', 1.2),
      staklo:
        '<rect x="4" y="4" width="23" height="32" fill="#f3e2bb"/><rect x="33" y="4" width="23" height="32" fill="#f3e2bb"/>' +
        l('M4 4h23v32H4zM33 4h23v32H33zM4 20h23M33 20h23', '#5d574d', 1.4),
    }[id] ?? ''),
  rucka: (id) =>
    okvir +
    (id === 'zlijeb'
      ? l('M0 20h60', boja[id], 3.5)
      : l('M0 20h60', '#b9b4aa', 1) + l('M17 9h26M17 29h26', boja[id] ?? '#1d1a18', 3)),
  sudopera: (id) =>
    okvir +
    ({
      podgradna:
        '<rect x="12" y="9" width="36" height="22" rx="2" fill="#a9adae"/><circle cx="30" cy="20" r="2" fill="#4a4d4f"/>',
      dvostruka:
        '<rect x="7" y="9" width="21" height="22" rx="2" fill="#a9adae"/><rect x="32" y="9" width="21" height="22" rx="2" fill="#a9adae"/><circle cx="17.5" cy="20" r="2" fill="#4a4d4f"/><circle cx="42.5" cy="20" r="2" fill="#4a4d4f"/>',
      keramicka:
        '<rect x="8" y="7" width="44" height="30" rx="2" fill="#fbfaf7" stroke="#9b968c"/><rect x="13" y="11" width="34" height="17" rx="2" fill="#d9d6cf"/>',
    }[id] ?? ''),
  slavina: (id) =>
    '<rect width="60" height="40" fill="#e6ddd0"/>' +
    l('M24 38V17a7 7 0 0 1 14 0v5', slavina[id] ?? '#1d1a18', 3.4, ' stroke-linecap="round"') +
    l('M24 30h7', slavina[id] ?? '#1d1a18', 2.6, ' stroke-linecap="round"'),
  ambijent: (id) =>
    ({
      jutro:
        '<rect width="60" height="40" fill="#f2d9b0"/><circle cx="42" cy="17" r="7" fill="#fff4d8"/><path d="M0 31l16-9 14 8 14-6 16 7v9H0z" fill="#8d9a86"/>',
      sjever:
        '<rect width="60" height="40" fill="#cfdae2"/><path d="M0 28l14-12 12 9 12-13 22 16v12H0z" fill="#7f929c"/>',
      grad: '<rect width="60" height="40" fill="#c9cdd0"/><path d="M0 40V20h9v-8h11v14h7V8h10v14h8v-7h15v25z" fill="#6f787e"/>',
    })[id] ?? '',
}
/** Mjere crteža su 60 × 40; oznaka dolazi iz podešavanja firme. */
export const crtic = (polje: string, id: string) =>
  `<svg viewBox="0 0 60 40" preserveAspectRatio="none" aria-hidden="true">${crtici[polje]?.(id) || okvir}</svg>`
