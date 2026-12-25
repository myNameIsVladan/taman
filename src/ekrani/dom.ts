// Kratke pomoćne funkcije za ekrane; sadržaj se uvijek upisuje kao tekst.
export const nadji = <T extends Element = HTMLElement>(s: string, u: ParentNode = document) => u.querySelector(s) as T
export const svi = <T extends Element = HTMLElement>(s: string, u: ParentNode = document) => [
  ...u.querySelectorAll<T>(s),
]
export const el = <K extends keyof HTMLElementTagNameMap>(
  ime: K,
  o: Record<string, string> = {},
  ...djeca: (Node | string)[]
): HTMLElementTagNameMap[K] => {
  const e = document.createElement(ime)
  for (const [k, v] of Object.entries(o)) e.setAttribute(k, v)
  e.append(...djeca)
  return e
}
/** Dugme koje trenutno ne radi ostaje dostupno tastaturi i čitaču. */
export const ugasi = (e: Element, da: boolean) => {
  if (da) e.setAttribute('aria-disabled', 'true')
  else e.removeAttribute('aria-disabled')
}
export const ugaseno = (e: Element | null) => e?.getAttribute('aria-disabled') === 'true'
/** Crtež se zamijeni, a fokus ostane na istom elementu. */
export const ucrtaj = (s: SVGSVGElement, w: number, h: number, sadrzaj: string) => {
  const f = s.contains(document.activeElement) ? document.activeElement?.getAttribute('data-el') : null
  s.setAttribute('viewBox', `0 0 ${w} ${h}`)
  s.innerHTML = sadrzaj
  if (f) s.querySelector<SVGElement>(`[data-el="${f}"]`)?.focus({ preventScroll: true })
}
/** Spisak elemenata po zidovima, isti u konfiguratoru i uz prijedloge. */
export const tabela = (naslov: string, zaglavlje: string[], redovi: string[][]) => {
  const t = el('table', {}, el('caption', {}, naslov))
  t.append(el('thead', {}, el('tr', {}, ...zaglavlje.map((z) => el('th', { scope: 'col' }, z)))))
  t.append(el('tbody', {}, ...redovi.map((r) => el('tr', {}, ...r.map((c) => el('td', {}, c))))))
  return t
}
