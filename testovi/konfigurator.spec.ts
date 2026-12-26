// Konfigurator kao kupac: mišem, prstom i tastaturom, sa 3D-om i bez njega.
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import type { Kuhinja } from '../src/kuhinja/model.ts'

type Prozor = Window & { __konf: { kuhinja(): Kuhinja } }
const kuhinja = (p: Page) => p.evaluate(() => (window as unknown as Prozor).__konf.kuhinja())
const redoslijed = async (p: Page, niz = 0) => (await kuhinja(p)).nizovi[niz]?.donji.map((e) => e.vrsta).join()
const spremno = (p: Page) => p.waitForSelector('body.spremno', { state: 'attached', timeout: 25_000 })
const bez3d = (p: Page) =>
  p.addInitScript(() => {
    const g = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, v: string, ...o: unknown[]) {
      return v.startsWith('webgl') ? null : (g as (...a: unknown[]) => unknown).call(this, v, ...o)
    } as typeof g
  })
const slusaj = (p: Page) => {
  const greske: string[] = []
  p.on('pageerror', (e) => greske.push(e.message))
  p.on('console', (m) => m.type() === 'error' && greske.push(m.text()))
  return greske
}
const cijena = (p: Page) => p.locator('[data-cijena]').textContent()

test('@3d plava linija mijenja dužinu, cijena i nacrt je prate, a „Vrati“ vraća cijelo povlačenje', async ({
  page,
}) => {
  const greske = slusaj(page)
  await page.goto('/napravite')
  await spremno(page)
  await page.waitForTimeout(600)
  const prije = await cijena(page)
  const q = await page.locator('#rucka').boundingBox()
  if (!q) throw new Error('nema ručke')
  const [x, y] = [q.x + 26, q.y + 26]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 30, y, { steps: 6 })
  await page.mouse.move(x + 60, y, { steps: 6 })
  await page.mouse.up()
  const d = (await kuhinja(page)).nizovi[0]?.duzina ?? 0
  expect(d).toBeLessThan(420)
  expect(d % 5).toBe(0)
  await expect(page.locator('#duz-0')).toHaveValue(String(d))
  expect(await cijena(page)).not.toBe(prije)
  await page.click('[data-vrati]')
  expect((await kuhinja(page)).nizovi[0]?.duzina).toBe(420)
  await expect(page.locator('[data-vrati]')).toHaveAttribute('aria-disabled', 'true')
  expect(greske).toEqual([])
})

test('@3d dodir fronta na slici bira element i otvara ga', async ({ page, isMobile }) => {
  await page.goto('/napravite?od=orah')
  await spremno(page)
  await page.waitForTimeout(800)
  const q = await page.locator('#platno').boundingBox()
  if (!q) throw new Error('nema platna')
  const na = { x: q.width / 2, y: q.height * 0.68 }
  if (isMobile) await page.locator('#platno').tap({ position: na })
  else await page.locator('#platno').click({ position: na })
  await expect(page.locator('#alat')).toBeVisible()
  await expect(page.locator('[data-el-ime]')).not.toBeEmpty()
  await expect(page.locator('[data-sirina]')).toHaveValue(/^\d+$/)
  await expect(page.locator('#izbor-zida')).toHaveValue('ostrvo')
  // radna ploča vodi do svog izbora u listi
  await page.click('[data-radi=gotovo]')
  const ploca = { x: q.width / 2, y: q.height * 0.62 }
  if (!isMobile) {
    await page.locator('#platno').click({ position: ploca })
    await expect(page.locator('[data-grupa=ploca]')).toBeInViewport()
  }
})

test('upis dužine: granice, pa ispravna mjera', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite')
  const p = page.locator('#duz-0')
  await p.fill('9')
  await p.press('Enter')
  await expect(p).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#duz-0-g')).toContainText('150')
  await p.fill('387')
  await p.press('Enter')
  await expect(p).not.toHaveAttribute('aria-invalid', 'true')
  expect((await kuhinja(page)).nizovi[0]?.duzina).toBe(387)
})

test('tastatura: biranje, pomjeranje, uklanjanje, Ctrl+Z i Escape', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite')
  const prije = await redoslijed(page)
  await page.locator('[data-nacrt] [data-el="0"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#alat')).toBeVisible()
  await page.keyboard.press('Shift+ArrowRight')
  expect(await redoslijed(page)).not.toBe(prije)
  await expect(page.locator('[data-nacrt] [data-el="1"]')).toBeFocused()
  await expect(page.locator('#javi')).toContainText('2. od')
  await page.keyboard.press('Delete')
  expect(((await redoslijed(page)) ?? '').split('ladice').length).toBeLessThan((prije ?? '').split('ladice').length)
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Control+z')
  expect(await redoslijed(page)).toBe(prije)
  await page.locator('[data-mijenjaj]').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#alat')).toBeHidden()
  // ručka na slici je klizač i bez miša
  await page.locator('[data-polje=boja] [aria-checked=true]').focus()
  await page.keyboard.press('ArrowRight')
  expect((await kuhinja(page)).izbor.boja).not.toBe('orah')
})

test('traka elementa: zamjena, dodavanje, upozorenje i „Ispravi“', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite')
  await page.locator('[data-mijenjaj]').click()
  await page.click('[data-radi=zamijeni]')
  await page.click('#alat-izbor [data-vrsta=vrata]')
  expect(await redoslijed(page)).toMatch(/^vrata/)
  await page.locator('[data-nacrt] [data-el="1"]').click()
  await page.click('[data-radi=desno]')
  await page.click('[data-radi=desno]')
  await expect(page.locator('#upozorenje')).toContainText('Mašina za suđe nije uz sudoperu')
  await page.click('[data-ispravi]')
  await expect(page.locator('#upozorenje')).toBeHidden()
  await expect(page.locator('#javi')).not.toBeEmpty()
})

test('širina elementa: upis i dugmad, a zid ostaje iste dužine', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite')
  await page.locator('[data-mijenjaj]').click()
  const niz = async () => (await kuhinja(page)).nizovi[0]
  const zbir = async () => (await niz())?.donji.reduce((s, e) => s + e.sirina, 0)
  const polje = page.locator('[data-sirina]')
  await polje.fill('53')
  await polje.press('Enter')
  await expect(polje).toHaveValue('53')
  expect((await niz())?.donji.some((e) => e.sirina === 53)).toBe(true)
  expect(await zbir()).toBe(420)
  await page.click('[data-radi=sire]')
  await expect(polje).not.toHaveValue('53')
  expect(await zbir()).toBe(420)
})

test('prevlačenje elementa na nacrtu mišem', async ({ page, isMobile }) => {
  test.skip(isMobile, 'na telefonu se element pomjera dugmadima')
  await bez3d(page)
  await page.goto('/napravite')
  const prije = await redoslijed(page)
  const q = await page.locator('[data-nacrt] [data-el="0"]').boundingBox()
  if (!q) throw new Error('nema elementa')
  await page.mouse.move(q.x + q.width / 2, q.y + q.height / 2)
  await page.mouse.down()
  await page.mouse.move(q.x + 120, q.y + q.height / 2, { steps: 8 })
  await page.mouse.up()
  expect(await redoslijed(page)).not.toBe(prije)
  await page.click('[data-vrati]')
  expect(await redoslijed(page)).toBe(prije)
})

test('viseći mijenjaju mjesta: dugme, miš i tastatura', async ({ page, isMobile }) => {
  await bez3d(page)
  await page.goto('/napravite?od=orah')
  const gornji = async () => (await kuhinja(page)).nizovi[0]?.gornji.map((e) => e.vrsta + e.sirina).join()
  const prvi = page.locator('[data-nacrt] [data-gore="1"]')
  await prvi.focus()
  await page.keyboard.press('Enter')
  const prije = await gornji()
  await page.click('[data-radi=desno]')
  const poslije = await gornji()
  expect(poslije).not.toBe(prije)
  await expect(page.locator('#javi')).toContainText('na zidu')
  await page.click('[data-radi=lijevo]')
  expect(await gornji()).toBe(prije)
  await page.locator('[data-nacrt] [data-gore="1"]').focus()
  await page.keyboard.press('Shift+ArrowRight')
  expect(await gornji()).toBe(poslije)
  // širi se i onaj do visokog elementa, i to na punih 5 cm
  await page.click('[data-radi=sire]')
  expect(Number(await page.inputValue('[data-sirina]')) % 5).toBe(0)
  expect(await gornji()).not.toBe(poslije)
  if (isMobile) return
  await page.goto('/napravite?od=orah')
  // crtež se pri otvaranju stranice zamijeni jednom, pa se mjeri tek kad stoji
  await expect.poll(() => prvi.boundingBox()).not.toBeNull()
  await page.waitForLoadState('networkidle')
  const q = await prvi.boundingBox()
  if (!q) throw new Error('nema visećeg')
  await page.mouse.move(q.x + q.width / 2, q.y + q.height / 2)
  await page.mouse.down()
  await page.mouse.move(q.x + q.width * 2, q.y + q.height / 2, { steps: 8 })
  await page.mouse.up()
  expect(await gornji()).toBe(poslije)
})

test('ugašeno dugme kaže zašto ne može', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite?od=orah')
  await page.locator('[data-nacrt] [data-el="5"]').focus()
  await page.keyboard.press('Enter')
  await page.locator('[data-radi=sire]').click({ force: true })
  await expect(page.locator('#javi')).toContainText('60 cm')
})

test('bez 3D-a rade nacrt, spisak, cijena i link', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite')
  await expect(page.locator('#stanje')).toContainText('3D')
  await expect(page.locator('#veliki')).toBeVisible()
  const prije = await cijena(page)
  await page.click('[data-polje=boja] [data-v=kreda]')
  expect(await cijena(page)).not.toBe(prije)
  await page.locator('.sp summary').click()
  await expect(page.locator('[data-spisak] table').first()).toBeVisible()
  await page.waitForTimeout(200)
  const link = page.url()
  expect(link).toContain('#k=')
  await page.evaluate(() => localStorage.clear())
  await page.goto('/')
  await page.goto(link)
  expect((await kuhinja(page)).izbor.boja).toBe('kreda')
})

test('pokvaren link se kaže, a posljednja kuhinja se pamti', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite#k=xxxx')
  await expect(page.locator('#javi')).not.toBeEmpty()
  await page.click('[data-polje=boja] [data-v=plava]')
  await page.goto('/')
  await page.goto('/napravite')
  expect((await kuhinja(page)).izbor.boja).toBe('plava')
})

test('@3d okretanje telefona i prekid veze ne gube kuhinju', async ({ page, context, isMobile }) => {
  await page.goto('/napravite')
  await spremno(page)
  await context.setOffline(true)
  await page.click('[data-polje=boja] [data-v=maslina]')
  if (isMobile) await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForTimeout(700)
  expect((await kuhinja(page)).izbor.boja).toBe('maslina')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await expect(page.locator('body')).toHaveClass(/spremno/)
  await expect(page.locator('[data-cijena]')).toBeInViewport()
})

for (const adresa of ['/napravite', '/en/napravite'])
  test(`pristupačnost i širina: ${adresa}`, async ({ page }) => {
    await bez3d(page)
    await page.goto(adresa)
    await page.locator('[data-mijenjaj]').click()
    await page.waitForTimeout(300)
    const r = await new AxeBuilder({ page }).analyze()
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })

test('@3d u 3D-u: izabrani element se prevlači mišem, šetnja radi, pristupačnost je čista', async ({
  page,
  isMobile,
}) => {
  const greske = slusaj(page)
  await page.goto('/napravite?od=orah')
  await spremno(page)
  await page.waitForTimeout(800)
  await page.locator('[data-mijenjaj]').click()
  await page.waitForTimeout(300)
  const r = await new AxeBuilder({ page }).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  if (!isMobile) {
    const prije = await redoslijed(page)
    const o = await page.evaluate(() => {
      const d = document.querySelector('#obris') as SVGPathElement
      const [a, b] = [d.getBBox(), document.querySelector('#platno')?.getBoundingClientRect() as DOMRect]
      return { x: b.left + a.x + a.width / 2, y: b.top + a.y + a.height * 0.6, w: a.width }
    })
    await page.mouse.move(o.x, o.y)
    await page.mouse.down()
    await page.mouse.move(o.x + o.w * 1.6, o.y, { steps: 10 })
    await page.mouse.move(o.x + o.w * 2.2, o.y, { steps: 10 })
    await page.mouse.up()
    expect(await redoslijed(page)).not.toBe(prije)
  }
  await page.click('[data-radi=gotovo]')
  await page.click('.pogledi [data-setnja]')
  await expect(page.locator('.hod')).toBeVisible()
  await page.locator('.hod .dosta').click()
  await expect(page.locator('.hod')).toBeHidden()
  expect(greske).toEqual([])
})

test('@3d dodir gornjeg dijela visokog elementa bira taj element, a ne prazno mjesto', async ({ page }) => {
  await page.goto('/napravite?od=orah')
  await spremno(page)
  await page.waitForTimeout(800)
  type Slika = { projekcija(niz: number, u: number, y: number, v: number): [number, number, number] }
  for (const otvoren of [false, true]) {
    // na telefonu se kamera poslije „Gotovo“ još vraća
    await page.waitForTimeout(1500)
    const [x, y] = await page.evaluate((otvoren) => {
      const S = (
        window as unknown as { __konf: { scena(): Slika & { otvori(n: number, e: number): void } } }
      ).__konf.scena()
      if (otvoren) S.otvori(0, 5)
      const b = document.querySelector('#platno')?.getBoundingClientRect() as DOMRect
      const p = S.projekcija(0, 3.9, 1.9, 0.6)
      return [b.left + p[0], b.top + p[1]] as const
    }, otvoren)
    await page.waitForTimeout(1200)
    await page.mouse.click(x, y)
    await expect(page.locator('[data-el-ime]')).toHaveText('Frižider')
    await page.click('[data-radi=gotovo]')
  }
})

test('@3d kad se 3D prekine usred rada, kuhinja ostaje na nacrtu', async ({ page }) => {
  await page.goto('/napravite')
  await spremno(page)
  await page.click('[data-polje=boja] [data-v=hrast]')
  await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('#platno')
    c?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
  })
  await expect(page.locator('#veliki')).toBeVisible()
  await expect(page.locator('#stanje')).toContainText('3D')
  await page.click('[data-polje=boja] [data-v=kreda]')
  expect((await kuhinja(page)).izbor.boja).toBe('kreda')
})

test('@3d doba dana stoji među izborima, a ne preko slike', async ({ page }) => {
  await page.goto('/napravite')
  await spremno(page)
  await expect(page.locator('#scena [data-dan]')).toHaveCount(0)
  const dan = page.locator('.lista [data-dan]')
  await dan.scrollIntoViewIfNeeded()
  await expect(page.locator('#platno')).toBeInViewport({ ratio: 0.9 })
  const prije = await page.locator('#platno').screenshot()
  await dan.focus()
  await page.keyboard.press('End')
  await expect(page.locator('[data-sat]')).toHaveText('21:00')
  await page.waitForTimeout(800)
  expect((await page.locator('#platno').screenshot()).equals(prije)).toBe(false)
})

test('@3d dok se element uređuje na telefonu, dugmad su ispod slike i ne pokrivaju kuhinju', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile)
  await page.goto('/napravite')
  await spremno(page)
  const visina = async () => (await page.locator('#platno').boundingBox())?.height ?? 0
  const prije = await visina()
  await page.locator('[data-mijenjaj]').click()
  const [s, a] = [await page.locator('#platno').boundingBox(), await page.locator('#alat').boundingBox()]
  if (!s || !a) throw new Error('nema slike ili trake')
  expect(await visina()).toBeGreaterThan(prije * 1.3)
  // čista slika iznad dugmadi zauzima bar polovinu ekrana, a dugmad stoje na njenom dnu
  expect(a.y - s.y).toBeGreaterThan((page.viewportSize()?.height ?? 0) * 0.5)
  expect(Math.abs(a.y + a.height - (s.y + s.height))).toBeLessThan(2)
  // izabrani element je cio u kadru iznad dugmadi
  await page.waitForTimeout(1200)
  const o = await page.locator('#obris').boundingBox()
  if (!o) throw new Error('nema okvira')
  expect(o.x).toBeGreaterThanOrEqual(0)
  expect(o.x + o.width).toBeLessThanOrEqual(s.width)
  expect(o.y + o.height).toBeLessThanOrEqual(a.y)
  await page.click('[data-radi=gotovo]')
  expect(Math.abs((await visina()) - prije)).toBeLessThan(2)
})

test('dužina se upisuje i u metrima', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite')
  const p = page.locator('#duz-0')
  for (const [upis, cm] of [
    ['4,05', '405'],
    ['3,5 m', '350'],
    ['3', '300'],
    ['412 cm', '412'],
  ] as const) {
    await p.fill(upis)
    await p.press('Enter')
    await expect(p).toHaveValue(cm)
    expect((await kuhinja(page)).nizovi[0]?.duzina).toBe(Number(cm))
  }
})

test('promjena cijene se kratko pokaže uz cijenu', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite?od=orah')
  const e = page.locator('[data-promjena]')
  await expect(e).not.toHaveClass(/da/)
  await page.click('[data-polje=boja] [data-v=plava]')
  await expect(e).toHaveClass(/da/)
  await expect(e).toHaveText(/^−[\d.]+ €$/)
  await expect(e).not.toHaveClass(/da/, { timeout: 5000 })
})

test('vodič: tri koraka, prođe i kad kupac sam uradi korak, i ne vraća se', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite')
  const v = page.locator('#vodic')
  await expect(v).toContainText('1 od 3')
  await page.fill('#duz-0', '390')
  await page.locator('#duz-0').press('Enter')
  await expect(v).toContainText('2 od 3')
  await v.locator('[data-v-dalje]').click()
  await expect(v).toContainText('3 od 3')
  await v.locator('[data-v-dalje]').click()
  await expect(v).toBeHidden()
  await page.reload()
  await expect(page.locator('#duz-0')).toHaveValue(/\d/)
  await expect(v).toBeHidden()
  await page.locator('button[data-vodic]').click()
  await expect(v).toContainText('1 od 3')
  await v.locator('[data-v-preskoci]').click()
  await expect(v).toBeHidden()
})

test('„Zamijeni“ i „Dodaj“ uz svaki naziv imaju sličicu', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite?od=orah')
  await page.locator('[data-mijenjaj]').click()
  for (const radi of ['zamijeni', 'dodaj']) {
    await page.click(`[data-radi=${radi}]`)
    const d = page.locator('#alat-izbor button')
    const n = await d.count()
    expect(n).toBeGreaterThan(4)
    await expect(page.locator('#alat-izbor svg')).toHaveCount(n)
    for (const s of await d.allInnerTexts()) expect(s.trim()).not.toBe('')
    expect(await page.locator('#alat-izbor svg').evaluateAll((x) => x.every((e) => e.children.length > 0))).toBe(true)
  }
})

test('budžet: pokaže gdje se štedi, primijeni i stane, a „Vrati“ vraća sve odjednom', async ({ page }) => {
  await bez3d(page)
  await page.goto('/napravite?od=orah')
  const prije = await cijena(page)
  await page.click('[data-otvori-cijenu]')
  const p = page.locator('[data-budzet]')
  await p.fill('abc')
  await p.press('Enter')
  await expect(p).toHaveAttribute('aria-invalid', 'true')
  await p.fill('9000')
  await p.press('Enter')
  await expect(p).not.toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('[data-b-naslov]')).toHaveText('Ovako staje u budžet')
  expect(await page.locator('[data-b-spisak] li').count()).toBeGreaterThan(0)
  const r = await new AxeBuilder({ page }).include('#racun').analyze()
  expect(r.violations.map((v) => v.id)).toEqual([])
  await page.click('[data-b-sve]')
  await expect(page.locator('[data-b-kratko]')).toHaveText('U budžetu')
  const najvise = Number((await cijena(page))?.split('–')[1]?.replace(/\D/g, ''))
  expect(najvise).toBeLessThanOrEqual(9000)
  if (await page.locator('#racun').isVisible()) await page.keyboard.press('Escape')
  await page.click('[data-vrati]')
  expect(await cijena(page)).toBe(prije)
})

test('@3d ostrvo se ne crta dok je izabran element iza njega, a vrati se na „Gotovo“', async ({ page }) => {
  const greske = slusaj(page)
  await page.goto('/napravite?od=orah')
  await spremno(page)
  const crtez = page.locator('#ostrvo-crtez')
  await expect(crtez).toHaveAttribute('d', '')
  await page.locator('[data-mijenjaj]').click()
  await expect(crtez).toHaveAttribute('d', /^M/)
  await page.click('[data-radi=gotovo]')
  await expect(crtez).toHaveAttribute('d', '')
  // element samog ostrva se vidi
  await page.selectOption('#izbor-zida', 'ostrvo', { force: true })
  await page.locator('[data-mijenjaj]').click()
  await page.waitForTimeout(800)
  await expect(crtez).toHaveAttribute('d', '')
  expect(greske).toEqual([])
})
