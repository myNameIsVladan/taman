import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

for (const put of ['/', '/en']) {
  test(`okvir ${put}: bez vodoravnog viška, grešaka i propusta u pristupačnosti`, async ({ page }) => {
    const greske: string[] = []
    page.on('console', (m) => m.type() === 'error' && greske.push(m.text()))
    page.on('pageerror', (e) => greske.push(e.message))
    await page.goto(put)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
    expect(greske).toEqual([])
  })
}

test('promjena jezika čuva kuhinju iz linka', async ({ page, isMobile }) => {
  await page.goto('/#k=proba')
  if (isMobile) await page.locator('[data-meni]').click()
  await page.locator(isMobile ? '#meni [data-jezik-veza]' : '.vrh [data-jezik-veza]').click()
  await expect(page).toHaveURL(/\/en#k=proba$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})
