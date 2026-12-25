// Raspored donjeg reda: mašina uz sudoperu, sudopera, pa ladice; ostatak ide u popunu. Koriste ga 3D, nacrt i cijena.
const STD = [.9, .8, .6, .5, .45, .4, .3]
export function raspored(R) {
  const masina = R >= 1.7 ? .6 : .45, sud = R >= 2.7 ? .9 : R >= 2.1 ? .8 : .6; let o = R - masina - sud, e = []; let n = 0
  while (o >= .2999 && n++ < 6) { const s = STD.find(s => s <= o + 1e-6 && (o - s >= .2999 || o - s < .16)) ?? STD.find(s => s <= o + 1e-6); e.push(s); o -= s }
  const desno = e.shift(), r = []; if (e.length) e.forEach(s => r.push({ v: 'ladice', s })); r.push({ v: 'masina', s: masina }, { v: 'sudopera', s: sud }); if (desno) r.push({ v: 'ladice', s: desno }); return { niz: r, popuna: Math.max(0, o) }
}
