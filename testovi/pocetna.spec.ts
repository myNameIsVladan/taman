// Početna: prva slika odmah, uvod u oba smjera, tri ulaza do konfiguratora i nastavak posljednje kuhinje.
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

const dio = (p: Page, v: number) =>
  p.evaluate((v) => {
    const u = document.querySelector('[data-uvod]') as HTMLElement
    const k = u.querySelector('.kadar') as HTMLElement
    scrollTo({ top: (u.offsetHeight - k.offsetHeight) * v, behavior: 'instant' })
  }, v)
/** Rečenica koja se trenutno vidi. */
const vidi = (p: Page) =>
  p.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.t')]
      .filter((e) => Number(getComputedStyle(e).opacity) > 0.9)
      .map((e) => e.querySelector('.vel')?.textContent)
      .join('|'),
  )
/** Sitna kopija platna, da se vidi da se slika mijenja. */
const boja = (p: Page) =>
  p.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 24
    const x = c.getContext('2d') as CanvasRenderingContext2D
    x.imageSmoothingQuality = 'high'
    x.drawImage(document.querySelector('#platno') as HTMLCanvasElement, 0, 0, 24, 24)
    return [...x.getImageData(0, 0, 24, 24).data]
  })
const kadrovi: [number, string][] = [
  [0, 'Kuhinja po mjeri.'],
  [0.12, 'Prvo povučemo liniju.'],
  [0.25, 'Onda crtamo oko vaših navika.'],
  [0.45, 'Jedno stablo, bez prekida.'],
  [0.65, 'Umjesto ručke, žlijeb.'],
  [0.84, 'Linija ostaje kao svjetlo.'],
  [1, 'Taman za vaš zid.'],
]

test('uvod: isti red kadrova naprijed i nazad, dugme uvijek tu, metar do 4,20 m', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#platno')).toHaveAttribute('data-spremno', '')
  // na početku se konac odapne i prah padne
  await page.waitForTimeout(2000)
  const boje: Record<string, string> = {}
  for (const smjer of [kadrovi, [...kadrovi].reverse()])
    for (const [v, s] of smjer) {
      await dio(page, v)
      await expect.poll(() => vidi(page)).toBe(s)
      await expect(page.locator('.vrh .dug')).toBeInViewport()
      await page.waitForTimeout(600)
      const b = (await boja(page)).join()
      // isti kadar izgleda isto odakle god da se do njega stigne
      if (boje[s]) expect(b).toBe(boje[s])
      boje[s] = b
    }
  expect(new Set(Object.values(boje)).size).toBe(7)
  await dio(page, 1)
  await expect(page.locator('.kuka b')).toHaveText('4,20 m')
  const ekrana = await page.evaluate(() => (document.querySelector('.uvod') as HTMLElement).offsetHeight / innerHeight)
  expect(ekrana - 1).toBeGreaterThanOrEqual(4)
  expect(ekrana).toBeLessThanOrEqual(5)
})

test('preskakanje uvoda vodi pravo na tri ulaza', async ({ page }) => {
  await page.goto('/')
  await page.click('[data-preskoci]')
  await expect(page.locator('#krecete h2')).toBeInViewport()
  await expect(page.locator('#krecete h2')).toBeFocused()
  expect(await page.evaluate(() => (document.querySelector('#krecete')?.getBoundingClientRect().top ?? 99) | 0)).toBe(0)
})

test('uz smanjeno kretanje tri mirne slike sa istim tekstom', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.uvod')).toBeHidden()
  const slike = page.locator('.mirno figure')
  await expect(slike).toHaveCount(3)
  await expect(slike.first().locator('img')).toBeVisible()
  const tekst = await page.locator('.mirno').innerText()
  for (const [, s] of kadrovi) expect(tekst).toContain(s)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((v) => v.id)).toEqual([])
})

test('moje mjere: zid se povlači i nastavlja u konfiguratoru', async ({ page }) => {
  await page.goto('/')
  const rucka = page.locator('.zid-ruc')
  await rucka.scrollIntoViewIfNeeded()
  await expect(page.locator('[data-elemenata]')).toHaveText(/^\d$/)
  const k = await rucka.boundingBox()
  if (!k) throw new Error('nema ručke')
  const [x, y] = [k.x + k.width / 2, k.y + k.height / 2]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 40, y, { steps: 5 })
  await page.mouse.up()
  const poslije = await rucka.boundingBox()
  // ručka ostaje pod prstom, u koracima od 5 cm
  expect(Math.abs((poslije?.x ?? 0) - k.x - 40)).toBeLessThan(6)
  await rucka.focus()
  await page.keyboard.press('Home')
  await expect(rucka).toHaveAttribute('aria-valuenow', '240')
  for (let i = 0; i < 14; i++) await page.keyboard.press('ArrowRight')
  await expect(rucka).toHaveAttribute('aria-valuetext', '3,10 m')
  const cijena = await page.locator('[data-cijena]').innerText()
  await page.click('[data-sa-zidom]')
  await expect(page.locator('#duz-0')).toHaveValue('310')
  expect(cijena).toMatch(/^\d\.\d{3}–\d\.\d{3} €$/)
})

test('rečenica predlaže jednu od šest kuhinja i otvara je', async ({ page }) => {
  await page.goto('/')
  await page.selectOption('#ton', 'tamna')
  await expect(page.locator('.predlog [data-ime]')).toHaveText('Tamna sa drvetom')
  await page.selectOption('#ko', 'porodica')
  await page.selectOption('#ton', 'svijetla')
  await expect(page.locator('.predlog [data-ime]')).toHaveText('Svijetli hrast i travertin')
  await expect(page.locator('.predlog [data-zasto]')).toHaveText(/^\S.*\.$/)
  await page.locator('.predlog img').scrollIntoViewIfNeeded()
  await expect
    .poll(() => page.locator('.predlog img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth))
    .toBe(1600)
  await page.click('.predlog a')
  await expect(page.locator('#duz-0')).toHaveValue('405')
})

test('šest kuhinja je u istoj razmjeri i svaka se otvara', async ({ page }) => {
  await page.goto('/')
  const razmjera = await page.locator('.sest li').evaluateAll((l) =>
    l.map((e) => {
      const m = Number((e as HTMLElement).style.getPropertyValue('--m')) + 0.15
      return Math.round((e as HTMLElement).offsetWidth / m)
    }),
  )
  expect(razmjera).toHaveLength(6)
  expect(Math.max(...razmjera) - Math.min(...razmjera)).toBeLessThanOrEqual(1)
  await page.locator('.sest a').nth(3).click()
  await expect(page.locator('#duz-0')).toHaveValue('300')
})

test('posljednja kuhinja se nudi pri povratku', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-nastavi]')).toBeHidden()
  await expect(page.locator('[data-nastavi-veza]')).toBeHidden()
  await page.goto('/napravite?od=plava')
  await page.fill('#duz-0', '290')
  await page.locator('#duz-0').blur()
  await page.goto('/')
  await expect(page.locator('[data-nastavi-veza]')).toBeVisible()
  await expect(page.locator('[data-posljednja]')).toHaveText('Plava, 2,90 m')
  await page.click('[data-nastavi] a')
  await expect(page.locator('#duz-0')).toHaveValue('290')
  await page.goto('/')
  await page.click('[data-nastavi] button')
  await page.reload()
  await expect(page.locator('[data-nastavi]')).toBeHidden()
})

test('@3d sa početne se otvara ladica u kuhinji', async ({ page }) => {
  await page.goto('/')
  await page.click('.ladica a')
  await expect(page.locator('[data-pogled=ladica]').first()).toHaveAttribute('aria-pressed', 'true', {
    timeout: 30_000,
  })
})

test('nijedna veza na početnoj ne vodi na stranicu koje nema', async ({ page, request }) => {
  for (const put of ['/', '/en']) {
    await page.goto(put)
    const veze = await page.evaluate(() => [
      ...new Set([...document.querySelectorAll<HTMLAnchorElement>('a[href]')].map((a) => a.pathname)),
    ])
    for (const v of veze) expect((await request.get(v)).status(), v).toBe(200)
    const sidra = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')]
        .map((a) => a.hash)
        .filter((h) => !h.startsWith('#k=') && !document.querySelector(h)),
    )
    expect(sidra).toEqual([])
  }
})

test('na sporom 4G prva slika do 2,5 s, a cijeli uvod do 5 MB', async ({ page }) => {
  const s = await page.context().newCDPSession(page)
  await s.send('Network.enable')
  await s.send('Network.setCacheDisabled', { cacheDisabled: true })
  // prosječan telefon na 4G: 9 Mb/s, 170 ms, četiri puta sporiji procesor
  await s.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 170,
    downloadThroughput: (9e6 / 8) * 0.9,
    uploadThroughput: (1.5e6 / 8) * 0.9,
  })
  await s.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  let bajtova = 0
  s.on('Network.loadingFinished', (e) => {
    bajtova += e.encodedDataLength
  })
  await page.addInitScript(() => {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) Object.assign(window, { __lcp: e.startTime })
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    Object.assign(window, { __pomak: 0 })
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[])
        if (!e.hadRecentInput) (window as unknown as { __pomak: number }).__pomak += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto('/')
  await expect(page.locator('#platno')).toHaveAttribute('data-spremno', '')
  // posljednja slika uvoda je jutro
  await page.waitForFunction(() =>
    performance.getEntriesByType('resource').some((e) => e.name.endsWith('-jutro.webp') && e.duration > 0),
  )
  const m = await page.evaluate(() => {
    const w = window as unknown as { __lcp: number; __pomak: number }
    return { slika: w.__lcp, pomak: w.__pomak }
  })
  console.log(
    `prva slika ${Math.round(m.slika)} ms, preuzeto ${Math.round(bajtova / 1024)} KB, pomak ${m.pomak.toFixed(3)}`,
  )
  expect(m.slika).toBeLessThan(2500)
  expect(bajtova).toBeLessThan(5e6)
  expect(m.pomak).toBeLessThan(0.02)
})

test('budžet na početnoj: uz svaku kuhinju piše da li staje, i isti iznos čeka u konfiguratoru', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sest [data-u-budzetu]:visible')).toHaveCount(0)
  await page.fill('[data-budzet]', '5000')
  await page.locator('[data-budzet]').blur()
  await expect(page.locator('[data-budzet]')).toHaveValue('5.000')
  const natpisi = page.locator('.sest [data-u-budzetu]')
  await expect(natpisi).toHaveCount(6)
  const svi = (await natpisi.allTextContents()).join()
  expect(svi).toContain('staje u budžet')
  expect(svi).toContain('€ preko budžeta')
  await page.goto('/napravite')
  await expect(page.locator('[data-budzet]')).toHaveValue('5.000')
  await expect(page.locator('[data-b-kratko]')).toContainText('Preko')
})
