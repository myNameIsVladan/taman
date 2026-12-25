// Grupe izbora: strelice idu na sljedeću opciju, a tabulator ulazi samo na izabranu.
const redom = (g: Element) => [...g.querySelectorAll<HTMLElement>('[role=radio]')].filter((r) => r.offsetParent)

export function oznaci(g: Element, izabrano: (r: HTMLElement) => boolean) {
  const sve = [...g.querySelectorAll<HTMLElement>('[role=radio]')]
  const ima = sve.find(izabrano)
  for (const r of sve) {
    r.setAttribute('aria-checked', String(r === ima))
    r.tabIndex = r === (ima ?? sve[0]) ? 0 : -1
  }
}
export function radioTipke(korijen: Document | Element = document) {
  korijen.addEventListener('keydown', (d) => {
    const e = d as KeyboardEvent
    const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    const r = (e.target as Element).closest<HTMLElement>('[role=radio]')
    const g = r?.closest('[role=radiogroup]')
    if (!s || !r || !g) return
    e.preventDefault()
    const sve = redom(g)
    const n = sve[(sve.indexOf(r) + s + sve.length) % sve.length]
    n?.focus()
    if (n?.getAttribute('aria-disabled') !== 'true') n?.click()
  })
}
