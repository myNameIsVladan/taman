// Kratka poruka na dnu; čitač ekrana je izgovori jer je #javi oblast sa statusom.
let sat = 0
export const javi = (s: string, trajanje = Math.max(3600, s.length * 65)) => {
  const j = document.querySelector<HTMLElement>('#javi')
  if (!j || !s) return
  j.textContent = s
  j.classList.add('da')
  clearTimeout(sat)
  sat = window.setTimeout(() => j.classList.remove('da'), trajanje)
}
