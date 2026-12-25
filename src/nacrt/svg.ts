// Crteži su običan tekst SVG-a: isti na ekranu, bez 3D-a i u PDF-u.
export const zaokruzi = (x: number) => Math.round(x * 100) / 100
const u = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
type Osobine = Record<string, string | number | undefined>

export const oznaka = (ime: string, o: Osobine, sadrzaj = '') => {
  const a = Object.entries(o)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => ` ${k}="${typeof v === 'number' ? zaokruzi(v) : u(v as string)}"`)
    .join('')
  return `<${ime}${a}>${sadrzaj}</${ime}>`
}
export const natpis = (x: number, y: number, s: string | number, klasa: string, o: Osobine = {}) =>
  oznaka('text', { x, y, class: klasa, 'text-anchor': 'middle', ...o }, u(String(s)))
export const linija = (x1: number, y1: number, x2: number, y2: number, klasa: string) =>
  oznaka('line', { x1, y1, x2, y2, class: klasa })
