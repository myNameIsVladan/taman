// Ponašanje okvira: meni na telefonu i promjena jezika koja čuva kuhinju iz linka i mjesto na strani (FR-008).
const meni = document.querySelector<HTMLDialogElement>('#meni')
document.querySelector('[data-meni]')?.addEventListener('click', () => meni?.showModal())
meni?.addEventListener('click', (e) => {
  if (e.target === meni || (e.target as Element).closest('[data-zatvori],a')) meni.close()
})

const KLJUC = 'mjesto'
for (const a of document.querySelectorAll<HTMLAnchorElement>('[data-jezik-veza]'))
  a.addEventListener('click', () => {
    a.href = a.pathname + location.search + location.hash
    const visina = document.documentElement.scrollHeight - innerHeight
    try {
      sessionStorage.setItem(KLJUC, JSON.stringify([a.pathname, visina > 0 ? scrollY / visina : 0]))
    } catch {} // bez čuvanja se stranica samo otvori od vrha
  })

try {
  const [put, udio] = JSON.parse(sessionStorage.getItem(KLJUC) ?? '[]')
  sessionStorage.removeItem(KLJUC)
  if (put === location.pathname)
    scrollTo({ top: udio * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' })
} catch {}
