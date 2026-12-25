import { expect, type Page, test } from '@playwright/test'
import type { Scena } from '../src/3d/scena.ts'
import type { kuhinje } from '../src/firma/kuhinje/index.ts'

declare global {
  interface Window {
    __s: Scena
    __k: typeof kuhinje
  }
}
const otvori = async (page: Page) => {
  const greske: string[] = []
  page.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && greske.push(m.text()))
  page.on('pageerror', (e) => greske.push(e.message))
  await page.goto('/proba-3d')
  await page.waitForFunction(() => window.__s, null, { timeout: 30_000 })
  return greske
}

test('@3d svih šest kuhinja se nacrta, ujutru i uveče, bez grešaka', async ({ page }) => {
  const greske = await otvori(page)
  const r = await page.evaluate(async () => {
    const izlaz: { id: string; sredina: number; razlika: number; poziva: number }[] = []
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 36
    const x = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
    for (const { id, kuhinja } of window.__k)
      for (const noc of [0, 1]) {
        await window.__s.postavi(kuhinja)
        const i = new Image()
        i.src = window.__s.slikaj({ w: 320, h: 180, n: 2, noc })
        await i.decode()
        x.drawImage(i, 0, 0, 64, 36)
        const p = [...x.getImageData(0, 0, 64, 36).data].filter((_, q) => q % 4 === 1)
        izlaz.push({
          id: `${id} ${noc}`,
          sredina: p.reduce((a, b) => a + b, 0) / p.length,
          razlika: Math.max(...p) - Math.min(...p),
          poziva: window.__s.mjerenje().poziva,
        })
      }
    return izlaz
  })
  expect(r).toHaveLength(12)
  for (const q of r) {
    expect(q.sredina, q.id).toBeGreaterThan(22)
    expect(q.sredina, q.id).toBeLessThan(215)
    expect(q.razlika, q.id).toBeGreaterThan(80)
    expect(q.poziva, q.id).toBeLessThan(700)
  }
  expect(greske).toEqual([])
})

test('@3d dodir otvara front, a drugi dodir ga zatvara', async ({ page }) => {
  const greske = await otvori(page)
  // sredina prvog donjeg elementa sa ladicama ili vratima u glavnom nizu kuhinje „bijela“
  const t = await page.evaluate(async () => {
    const k = window.__k[0].kuhinja
    await window.__s.postavi(k)
    window.__s.idi('cijela', 0.01)
    await new Promise((ok) => setTimeout(ok, 500))
    const n = k.nizovi[0]
    let od = 0
    for (const e of n.donji) {
      if (e.vrsta === 'sudopera') break
      od += e.sirina
    }
    const s = n.donji.find((e) => e.vrsta === 'sudopera')?.sirina ?? 60
    return window.__s.projekcija(0, (od + s / 2) / 100, 0.45, 0.6)
  })
  const stanje = () =>
    page.evaluate(() => {
      let n = 0
      window.__s.unutra().kuh.traverse((o) => {
        if (o.userData.cilj === 1) n++
      })
      return n
    })
  await page.mouse.click(t[0], t[1])
  await expect.poll(stanje).toBe(1)
  await page.waitForTimeout(900)
  await page.evaluate(() => window.__s.otvoriSve(false))
  await expect.poll(stanje).toBe(0)
  expect(greske).toEqual([])
})

test('@3d šetnja tastaturom pomjera pogled, a Escape vraća cijelu kuhinju', async ({ page }) => {
  await otvori(page)
  const dugme = page.locator('[data-setnja]')
  await dugme.click()
  await expect(dugme).toHaveAttribute('aria-pressed', 'true')
  const mjesto = () => page.evaluate(() => window.__s.projekcija(0, 1, 1, 0.6).map(Math.round).join())
  await page.waitForTimeout(300)
  const prije = await mjesto()
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(700)
  await page.keyboard.up('ArrowUp')
  expect(await mjesto()).not.toBe(prije)
  await page.keyboard.press('Escape')
  await expect(dugme).toHaveAttribute('aria-pressed', 'false')
})

test('@3d bez 3D-a i kad se 3D prekine stranica to kaže riječima', async ({ page, context }) => {
  await otvori(page)
  await page.evaluate(() =>
    document.querySelector('canvas')?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(),
  )
  await expect.poll(() => page.locator('#stanje').textContent()).toContain('ne može prikazati')
  const druga = await context.newPage()
  await druga.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext
  })
  await druga.goto('/proba-3d')
  await expect(druga.locator('#stanje')).toContainText('ne može prikazati')
})
