// US7: Kuhinje, jedna kuhinja, Materijali i Kako radimo.
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { kuhinje } from '../src/firma/kuhinje/index.ts'
import { materijali } from '../src/firma/materijali.ts'
import { cijena } from '../src/kuhinja/cijena.ts'
import { procitaj, zapisi } from '../src/kuhinja/link.ts'
import { brojevi } from '../src/tekst/brojevi.ts'

const vidljive = (p: Page) => p.locator('[data-stavka]:visible')
const pomjeri = (p: Page, sta: string, v: number) =>
  p.locator(sta).evaluate((e, v) => {
    ;(e as HTMLInputElement).value = String(v)
    e.dispatchEvent(new Event('input', { bubbles: true }))
  }, v)
/** Kuhinja zapisana u linku. */
const izAdrese = (href: string | null) => {
  const r = procitaj(new URLSearchParams((href ?? '').split('#')[1]).get('k') ?? '')
  if (!('kuhinja' in r)) throw new Error(`nema kuhinje u ${href}`)
  return r.kuhinja
}

test('kuhinje: svih šest u istoj razmjeri, filteri nivo, oblik i dužina', async ({ page }) => {
  await page.goto('/kuhinje')
  await expect(vidljive(page)).toHaveCount(6)
  // širina slike prema dužini zida je ista za sve
  const razmjere = await page
    .locator('[data-stavka]')
    .evaluateAll((l) =>
      l.map((e) => (e.querySelector('img') as HTMLElement).offsetWidth / (Number((e as HTMLElement).dataset.zid) + 15)),
    )
  expect(Math.max(...razmjere) / Math.min(...razmjere)).toBeLessThan(1.02)

  await page.click('[data-f=nivo][data-w=osnovna]')
  await expect(vidljive(page)).toHaveCount(2)
  await expect(page.locator('[data-broj]')).toHaveText('2 kuhinje')
  await page.click('[data-f=oblik][data-w=L]')
  await expect(vidljive(page)).toHaveCount(1)
  await expect(page.locator('[data-broj]')).toHaveText('1 kuhinja')
  await page.click('[data-f=oblik][data-w=ostrvo]')
  await expect(vidljive(page)).toHaveCount(0)
  await expect(page.locator('[data-prazno]')).toBeVisible()
  await page.click('[data-sve]')
  await expect(vidljive(page)).toHaveCount(6)

  await pomjeri(page, '[data-do]', 300)
  await expect(vidljive(page)).toHaveCount(3)
  await expect(page.locator('[data-duzina]')).toHaveText('3,00 m')
})

for (const k of kuhinje)
  test(`jedna kuhinja: ${k.id}`, async ({ page }) => {
    await page.goto(`/kuhinje/${k.id}`)
    await expect(page.locator('h1')).toHaveText(k.ime.me)
    await expect(page.locator('.pec')).toHaveText('Ogledni projekat')
    await expect(page.locator('.velika-c b')).toContainText('€')
    await expect(page.locator('.j-t .dug')).toHaveAttribute('href', `/napravite?od=${k.id}`)
    // jutro i veče
    await pomjeri(page, '[data-dan]', 100)
    await expect(page.locator('[data-sat]')).toHaveText('21:00')
    await expect(page.locator('.dan-sl .vece')).toHaveCSS('opacity', '1')
    // prije i poslije
    await pomjeri(page, '[data-prije]', 80)
    expect(await page.locator('[data-pp]').evaluate((e) => (e as HTMLElement).style.getPropertyValue('--p'))).toBe(
      '0.8',
    )
    // crtež svakog zida i tlocrt
    const crteza = k.kuhinja.nizovi.length + 1
    await expect(page.locator('[data-crtezi] svg')).toHaveCount(crteza)
    for (let i = 0; i < crteza; i++)
      await expect.poll(() => page.locator('[data-crtezi] svg').nth(i).locator('*').count()).toBeGreaterThan(5)
    // sve slike postoje
    const lose = await page.evaluate(async () => {
      const l = [...document.querySelectorAll<HTMLImageElement>('main img')]
      for (const i of l) i.loading = 'eager'
      await Promise.all(l.map((i) => i.decode().catch(() => {})))
      return l.filter((i) => !i.naturalWidth).map((i) => i.src)
    })
    expect(lose).toEqual([])
  })

test('iz galerije u konfigurator: „Krenite od ove“ otvara baš tu kuhinju', async ({ page }) => {
  await page.goto('/kuhinje')
  await page.locator('[data-stavka] a[href$="/plava"]').click()
  await page.click('.j-t .dug')
  await expect(page).toHaveURL(/\/napravite/)
  await expect(page.locator('#duz-0')).toHaveValue('300')
  const plava = kuhinje.find((k) => k.id === 'plava')?.kuhinja ?? kuhinje[0].kuhinja
  await expect(page.locator('[data-cijena]').first()).toContainText(brojevi('me').broj(cijena(plava).od))
})

test('materijali: prostor i mreža, uzorak u tri kadra, dodavanje u kuhinju na kojoj se radi', async ({ page }) => {
  const maslinasta = kuhinje.find((k) => k.id === 'maslinasta')?.kuhinja
  if (!maslinasta) throw new Error('nema maslinaste')
  await page.goto('/materijali')
  await expect(page.locator('.prostor')).toBeVisible()
  await page.click('[data-prikaz=mreza]')
  await expect(page.locator('.prostor')).toBeHidden()
  await expect(page.locator('[data-m-grupa]:visible')).toHaveCount(materijali.filter((m) => m.uPonudi).length)
  await page.click('button[data-grupa=ploca]')
  await expect(page.locator('[data-m-grupa]:visible')).toHaveCount(4)

  await page.click('.legenda [data-m=travertin]')
  const prozor = page.locator('#uzorak')
  await expect(prozor).toBeVisible()
  await expect(prozor.locator('h2')).toHaveText('Travertin')
  await expect(prozor.locator('[data-nivo]')).toHaveText('€€€, skuplje')
  for (const kadar of ['izbliza', 'kuhinja', 'ruka']) {
    await prozor.locator(`[data-kako=${kadar}]`).click()
    const slika = prozor.locator(`[data-kadar=${kadar}]`)
    await expect(slika).toHaveCSS('opacity', '1')
    await expect.poll(() => slika.evaluate((e) => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
  // bez svoje kuhinje kreće se od ogledne
  const dodaj = prozor.locator('[data-dodaj]')
  expect(izAdrese(await dodaj.getAttribute('href')).izbor.ploca).toBe('travertin')
  await page.keyboard.press('Escape')
  await expect(prozor).toBeHidden()
  await expect(page.locator('.legenda [data-m=travertin]')).toBeFocused()

  // sa svojom kuhinjom mijenja se samo taj materijal
  await page.evaluate((z) => localStorage.setItem('kuhinja', z), zapisi(maslinasta))
  await page.goto('/materijali?m=orah')
  await expect(prozor).toBeVisible()
  const nova = izAdrese(await dodaj.getAttribute('href'))
  expect(nova).toEqual({ ...maslinasta, izbor: { ...maslinasta.izbor, boja: 'orah', bojaGore: 'orah' } })
  await dodaj.click()
  await expect(page).toHaveURL(/\/napravite/)
  await expect.poll(() => page.evaluate(() => Object.values(localStorage).join())).toContain(zapisi(nova))
  // sljedeći materijal ide u istu kuhinju, a prethodni ostaje
  await page.goto('/materijali?m=pod-tamni')
  expect(izAdrese(await dodaj.getAttribute('href')).izbor).toEqual({ ...nova.izbor, pod: 'pod-tamni' })
})

test('svaki materijal ima sva tri kadra', async ({ request }) => {
  for (const m of materijali.filter((x) => x.uPonudi))
    for (const kadar of ['izbliza', 'kuhinja', 'ruka'])
      expect((await request.get(`/slike/materijali/${kadar}/${m.id}.webp`)).status(), `${kadar}/${m.id}`).toBe(200)
})

test('kako radimo: četiri koraka i ko šta radi', async ({ page }) => {
  await page.goto('/kako-radimo')
  await expect(page.locator('.posao h2')).toHaveText(['Mjerenje', 'Nacrt', 'Izrada', 'Montaža'])
  for (const p of await page.locator('.posao li').all()) {
    await expect(p.locator('p').nth(0)).toContainText('Vi:')
    await expect(p.locator('p').nth(1)).toContainText('Mi:')
  }
  await page.locator('.pit summary').first().click()
  await expect(page.locator('.pit details p').first()).toBeVisible()
})

for (const put of [
  'kuhinje',
  'kuhinje/plava',
  'materijali',
  'materijali?prikaz=mreza',
  'materijali?m=orah',
  'kako-radimo',
])
  test(`oba jezika, bez viška širine i bez grešaka pristupačnosti: ${put}`, async ({ page }) => {
    const greske: string[] = []
    page.on('pageerror', (e) => greske.push(e.message))
    for (const j of ['', '/en']) {
      await page.goto(`${j}/${put}`)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      await page.waitForTimeout(400)
      const r = await new AxeBuilder({ page }).analyze()
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([])
    }
    expect(greske).toEqual([])
  })
