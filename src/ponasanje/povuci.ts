// Povlačenje prstom ili mišem: jedan pokazivač, drži ga i van elementa, Escape vraća na početak.
export type Povlacenje = {
  /** Vraća false kad povlačenje ovdje ne smije da počne. */
  pocni(e: PointerEvent): boolean | undefined
  pomjeri(dx: number, dy: number, e: PointerEvent): void
  kraj?(pomjereno: boolean, otkazano: boolean): void
}
export const PRAG = 6

export function povuci(el: Element, p: Povlacenje, prag = 0, o: AddEventListenerOptions = {}) {
  el.addEventListener(
    'pointerdown',
    (d) => {
      const e = d as PointerEvent
      if (!e.isPrimary || e.button || p.pocni(e) === false) return
      const [x, y] = [e.clientX, e.clientY]
      const s = new AbortController()
      const O = { signal: s.signal, capture: true }
      let pomjereno = false
      const kraj = (otkazano: boolean) => {
        s.abort()
        p.kraj?.(pomjereno, otkazano)
      }
      // sluša se na prozoru, pa crtež smije da se nacrta iznova usred povlačenja
      addEventListener(
        'pointermove',
        (m) => {
          if (m.pointerId !== e.pointerId) return
          const [dx, dy] = [m.clientX - x, m.clientY - y]
          if (!pomjereno && Math.hypot(dx, dy) < prag) return
          pomjereno = true
          m.preventDefault()
          p.pomjeri(dx, dy, m)
        },
        O,
      )
      addEventListener('pointerup', (m) => m.pointerId === e.pointerId && kraj(false), O)
      addEventListener('pointercancel', (m) => m.pointerId === e.pointerId && kraj(true), O)
      addEventListener(
        'keydown',
        (t) => {
          if (t.key !== 'Escape') return
          t.stopPropagation()
          kraj(true)
        },
        O,
      )
    },
    o,
  )
}

/** Strelice na klizaču: 5 cm, sa Shift 1 cm, PageUp i PageDown 25 cm. */
export const korakTipke = (e: KeyboardEvent): number => {
  const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
  if (s) return s * (e.shiftKey ? 1 : 5)
  return e.key === 'PageUp' ? 25 : e.key === 'PageDown' ? -25 : 0
}
