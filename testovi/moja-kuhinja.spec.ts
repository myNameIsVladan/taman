import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

/** Kuhinja sa jednom izmjenom; vraća zapis iz adrese. */
const napravi = async (page: Page, od = 'maslinasta', cm = '300') => {
  await page.goto(`/napravite?od=${od}`)
  await page.fill('#duz-0', cm)
  await page.locator('#duz-0').blur()
  await expect(page).toHaveURL(/#k=/)
  await expect(page.locator('#duz-0')).toHaveValue(cm)
  await page.waitForTimeout(150)
  return new URL(page.url()).hash
}
const brojke = (page: Page) =>
  page.evaluate(() => {
    const s = (q: string) => document.querySelector(q)?.textContent?.trim() ?? ''
    return {
      cijena: s('[data-cijena]'),
      stavke: s('[data-stavke]'),
      spisak: s('[data-spisak]'),
    }
  })
const bez3d = (page: Page) =>
  page.addInitScript(() => {
    const staro = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, v: string, ...o: unknown[]) {
      return /webgl/.test(v) ? null : (staro as (...x: unknown[]) => unknown).call(this, v, ...o)
    } as typeof staro
  })

test('ista kuhinja u konfiguratoru, na „Moja kuhinja“ i na drugom uređaju', async ({ page, browser }) => {
  await bez3d(page)
  await napravi(page)
  const prije = await brojke(page)
  const u = page.locator('[data-moja-veza]').filter({ visible: true })
  await u.first().scrollIntoViewIfNeeded()
  await u.first().click()
  await expect(page.locator('h1')).toHaveText('Maslinasta, 3,00 m')
  expect(await brojke(page)).toEqual(prije)
  const link = await page.inputValue('#veza')
  expect(link).toMatch(/\/napravite#k=[\w-]+$/)
  // drugi uređaj: prazan pregledač, bez zapamćene kuhinje
  const drugi = await browser.newContext()
  const p = await drugi.newPage()
  await bez3d(p)
  await p.goto(link)
  await expect(p.locator('#duz-0')).toHaveValue('300')
  expect(await brojke(p)).toEqual(prije)
  await drugi.close()
})

test('uređaji se uključuju u cijenu i ostaju u linku', async ({ page }) => {
  await bez3d(page)
  await page.goto('/moja-kuhinja')
  await expect(page.locator('[data-ogledna]')).toBeVisible()
  const [cijena, link] = [await page.textContent('[data-cijena]'), await page.inputValue('#veza')]
  await page.click('.kvac')
  await expect(page.locator('[data-cijena]')).not.toHaveText(cijena ?? '')
  expect(await page.inputValue('#veza')).not.toBe(link)
  const nova = await page.textContent('[data-cijena]')
  await page.goto('/moja-kuhinja')
  await expect(page.locator('[data-cijena]')).toHaveText(nova ?? '')
  await expect(page.locator('[data-ogledna]')).toBeHidden()
})

test('oštećen link se kaže, a strana i dalje radi', async ({ page }) => {
  await bez3d(page)
  for (const s of ['moja-kuhinja', 'nacrt', 'uporedi']) {
    await page.goto(`/${s}#k=1xxxx`)
    await expect(page.locator('#javi')).toContainText('nepotpun')
  }
  await expect(page.locator('[data-verzija] [data-ime]').first()).toHaveText('Orah, 4,20 m')
})

test('primjer upita: termin se bira i ništa se ne šalje', async ({ page }) => {
  await bez3d(page)
  const poslato: string[] = []
  page.on('request', (r) => r.method() !== 'GET' && poslato.push(r.url()))
  await page.goto('/moja-kuhinja')
  await expect(page.locator('.demo')).toContainText('Ništa se ne šalje')
  const treci = page.locator('[data-termini] button').nth(2)
  await treci.click()
  await expect(treci).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('[data-u-termin]')).toHaveText(((await treci.getAttribute('data-v')) ?? '').toLowerCase())
  await page.click('[data-posalji]')
  await expect(page.locator('[data-poslato]')).toBeFocused()
  await expect(page.locator('.upit input')).toHaveCount(0)
  expect(poslato).toEqual([])
})

test('poređenje pokazuje samo razlike i cijenu', async ({ page }) => {
  await bez3d(page)
  const a = await napravi(page, 'maslinasta', '300')
  const b = await napravi(page, 'maslinasta', '330')
  await page.goto(`/uporedi${a}`)
  await expect(page.locator('[data-primjer]')).toBeVisible()
  await page.fill('#drugi', 'https://primjer.me/nesto')
  await page.click('.up-f button')
  await expect(page.locator('#drugi-g')).toContainText('nije link kuhinje')
  await page.fill('#drugi', `https://drugi-uredjaj.me/napravite${b}`)
  await page.click('.up-f button')
  await expect(page.locator('[data-verzija] [data-ime]')).toHaveText(['Maslinasta, 3,00 m', 'Maslinasta, 3,30 m'])
  await expect(page.locator('[data-tabela] tr').first()).toHaveText('Glavni zid, dužina3,00 m3,30 m')
  await expect(page.locator('[data-tabela]')).not.toContainText('Radna ploča')
  await expect(page.locator('[data-razlika]')).toContainText('skuplja za')
  // poređenje se dijeli jednim linkom
  await page.reload()
  await expect(page.locator('[data-verzija] [data-ime]')).toHaveText(['Maslinasta, 3,00 m', 'Maslinasta, 3,30 m'])
  await page.fill('#drugi', `x${a}`)
  await page.click('.up-f button')
  await expect(page.locator('[data-iste]')).toBeVisible()
})

for (const put of ['/moja-kuhinja', '/en/moja-kuhinja', '/nacrt', '/en/nacrt', '/uporedi', '/en/uporedi'])
  test(`pristupačnost i širina: ${put}`, async ({ page }) => {
    await bez3d(page)
    const greske: string[] = []
    page.on('pageerror', (e) => greske.push(e.message))
    await page.goto(put)
    await expect(page.locator('[data-bez3d], .a4').first()).toBeAttached()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([])
    expect(greske).toEqual([])
  })

for (const slika of ['bez slike', '@3d sa slikom'])
  test(`PDF ${slika}: preuzima se i ima sve listove`, async ({ page }, info) => {
    if (slika === 'bez slike') await bez3d(page)
    await page.goto('/moja-kuhinja')
    if (slika !== 'bez slike') await expect(page.locator('figure.ceka')).toHaveCount(0, { timeout: 40_000 })
    const [fajl] = await Promise.all([page.waitForEvent('download', { timeout: 40_000 }), page.click('[data-pdf]')])
    expect(fajl.suggestedFilename()).toBe('taman-orah-4-20-m.pdf')
    const put = info.outputPath('nacrt.pdf')
    await fajl.saveAs(put)
    const { readFile } = await import('node:fs/promises')
    const s = (await readFile(put)).toString('latin1')
    // orah: slika, mjere, dva niza, spisak
    expect(s.match(/\/Type \/Page\b/g)).toHaveLength(5)
    expect(s.includes('/DCTDecode')).toBe(slika !== 'bez slike')
    await expect(page.locator('[data-pdf-stanje] a')).toHaveAttribute('href', /^blob:/)
  })

test('@3d prazna slika se ne prikazuje kao gotova, a PDF ostaje sa nacrtom', async ({ page }) => {
  // grafička bez memorije vrati crnu sliku bez greške
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toDataURL = () =>
      'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
  })
  await page.goto('/moja-kuhinja')
  await expect(page.locator('[data-bez3d]')).toBeVisible({ timeout: 40_000 })
  await expect(page.locator('[data-slike]')).toBeHidden()
  const [fajl] = await Promise.all([page.waitForEvent('download'), page.click('[data-pdf]')])
  expect(fajl.suggestedFilename()).toMatch(/\.pdf$/)
})

test('nacrt za majstora: prekidač, link i svoj PDF', async ({ page }, info) => {
  await bez3d(page)
  await page.goto('/moja-kuhinja')
  await page.getByRole('link', { name: 'Nacrt za majstora' }).click()
  await expect(page).toHaveURL(/#k=[\w-]+&za=majstor$/)
  await expect(page.getByRole('button', { name: 'Za majstora' })).toHaveAttribute('aria-pressed', 'true')
  const listova = await page.locator('.a4').count()
  expect(listova).toBeGreaterThan(8)
  for (const naslov of ['Krojna lista', 'Radna ploča', 'Presjek', 'Frontovi i okov'])
    await expect(page.locator('.a4', { hasText: naslov }).first()).toBeAttached()
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
  const [fajl] = await Promise.all([page.waitForEvent('download', { timeout: 40_000 }), page.click('[data-pdf]')])
  expect(fajl.suggestedFilename()).toBe('taman-orah-4-20-m-za-majstora.pdf')
  const put = info.outputPath('majstor.pdf')
  await fajl.saveAs(put)
  const { readFile } = await import('node:fs/promises')
  expect((await readFile(put)).toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(listova)
  await page.getByRole('button', { name: 'Za vas' }).click()
  await expect(page.locator('.a4')).toHaveCount(5)
  await expect(page).not.toHaveURL(/za=majstor/)
})
