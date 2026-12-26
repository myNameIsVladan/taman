// Slika kuhinje na zid kupca i kuhinja sa slike u 3D (US8, US11). Odgovori servera su lažni.
import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { kuhinje } from '../src/firma/kuhinje/index.ts'
import { zapisi } from '../src/kuhinja/link.ts'
import type { Kuhinja } from '../src/kuhinja/model.ts'
import { me } from '../src/tekst/me.ts'

const SLIKA = 'public/slike/cijela/plava.webp'
const SOBA = 'public/slike/ai/ai-prije.webp'
const plava = kuhinje.find((k) => k.id === 'plava')?.kuhinja as Kuhinja
const axe = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
const stanje = (page: Page, s: string) => page.locator(`[data-stanje=${s}]`)

type Odg = [status: number, tijelo: object]
/** Presretnuti pozivi; vraća šta je poslato na koju rutu. */
async function priprema(page: Page, odgovori: Record<string, Odg>, ai: object = {}) {
  await page.addInitScript(() => {
    const staro = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, v: string, ...o: unknown[]) {
      return /webgl/.test(v) ? null : (staro as (...x: unknown[]) => unknown).call(this, v, ...o)
    } as typeof staro
  })
  const poslato: { put: string; tijelo: string }[] = []
  await page.route('**/api/**', async (r) => {
    const put = new URL(r.request().url()).pathname
    if (put === '/api/stanje') return r.fulfill({ json: { slike: 2, poruke: 10, citanja: 5, ukljuceno: true, ...ai } })
    poslato.push({ put, tijelo: r.request().postDataBuffer()?.toString('latin1') ?? '' })
    const [status, json] = odgovori[put] ?? [500, {}]
    await r.fulfill({ status, json })
  })
  return poslato
}

test('kuhinja sa slike: pročita se, kaže šta je približno i otvara se u konfiguratoru', async ({ page }) => {
  const poslato = await priprema(page, {
    '/api/prepoznaj': [
      200,
      {
        zapis: zapisi(plava),
        iznova: true,
        bezDijela: false,
        cijela: false,
        odsjeceno: true,
        priblizno: ['boja', 'rucka'],
        preostalo: 4,
      },
    ],
  })
  await page.goto('/kuhinje')
  await page.click('a[href="/sa-slike"]')
  await expect(page.locator('h1')).toHaveText(me.slk.glava)
  await expect(page.locator('[data-ostalo]').first()).toHaveText('Danas možete da pročitate još 5 slika.')
  await axe(page)
  await page.click('[data-slozi]')
  await expect(page.locator('[data-greska=slika]')).toHaveText(me.slk.fali)
  await expect(page.locator('[data-greska=saglasnost]')).toHaveText(me.foto.faliSaglasnost)
  await page.setInputFiles('#slika', SLIKA)
  await expect(page.locator('[data-fajl-tekst]')).toHaveText(me.slk.druga)
  await page.fill('#duzina', '12')
  await page.check('#saglasnost')
  await page.click('[data-slozi]')
  await expect(page.locator('[data-greska=duzina]')).toHaveText(me.slk.losaDuzina)
  expect(poslato).toHaveLength(0)
  await page.fill('#duzina', '3,6 m')
  await page.click('[data-slozi]')
  await expect(stanje(page, 'gotovo')).toBeVisible()
  expect(poslato[0]?.tijelo).toMatch(/name="duzina"\s+360\s/)
  await expect(page.locator('[data-napomene] li')).toHaveCount(3)
  await expect(page.locator('[data-napomene]')).toContainText('Nemamo isto, pa smo uzeli najbliže')
  await expect(page.locator('[data-procitano]')).toContainText('€')
  await axe(page)
  await page.click('[data-stanje=gotovo] [data-na=napravite]')
  await expect(page).toHaveURL((u) => u.pathname === '/napravite' && u.hash === `#k=${zapisi(plava)}`)
})

test('klik dok se slika još priprema čeka sliku, i šalje se samo jednom', async ({ page }) => {
  await page.addInitScript(() => {
    const pravi = window.createImageBitmap.bind(window) as (...a: unknown[]) => Promise<ImageBitmap>
    window.createImageBitmap = (async (...a: unknown[]) => {
      await new Promise((g) => setTimeout(g, 1200))
      return pravi(...a)
    }) as typeof window.createImageBitmap
  })
  const poslato = await priprema(page, {
    '/api/prepoznaj': [422, { greska: 'nije_kuhinja' }],
    '/api/slika': [503, { greska: 'ai_nedostupan' }],
  })
  await page.goto('/sa-slike')
  await page.check('#saglasnost')
  await page.setInputFiles('#slika', SOBA)
  await page.click('[data-slozi]')
  await page.click('[data-slozi]')
  await expect(page.locator('[data-razlog]')).toHaveText(me.slk.nijeKuhinja)
  expect(poslato).toHaveLength(1)
  // na fotografiji: slika kuhinje koja se još priprema mora da ode uz sobu
  await page.goto('/fotografija')
  await page.check('#saglasnost')
  await page.setInputFiles('#foto', SOBA)
  await page.setInputFiles('#uzor', SLIKA)
  await page.click('[data-napravi]')
  await expect(stanje(page, 'greska')).toBeVisible()
  expect(poslato).toHaveLength(2)
  expect(poslato[1]?.tijelo).toContain('name="uzor"')
})

test('kuhinja sa slike: razlog kad ne uspije, i limit', async ({ page }) => {
  await priprema(page, { '/api/prepoznaj': [422, { greska: 'nije_kuhinja' }] })
  await page.goto('/sa-slike')
  await page.setInputFiles('#slika', SOBA)
  await page.check('#saglasnost')
  await page.click('[data-slozi]')
  await expect(page.locator('[data-razlog]')).toHaveText(me.slk.nijeKuhinja)
  await page.click('[data-stanje=greska] [data-ponovo]')
  await expect(stanje(page, 'izbor')).toBeVisible()
  await priprema(page, {}, { citanja: 0, kada: '2020-01-01' })
  await page.goto('/en/sa-slike')
  await expect(stanje(page, 'limit')).toContainText('You can try again tomorrow.')
  await axe(page)
})

test('fotografija: slika kuhinje je po želji, ide umjesto naše, pa u 3D', async ({ page }) => {
  const slika = readFileSync('public/slike/ai/ai-poslije.webp').toString('base64')
  const poslato = await priprema(page, { '/api/slika': [200, { slika, preostalo: 1 }] })
  await page.goto('/fotografija')
  await page.setInputFiles('#foto', SOBA)
  await page.setInputFiles('#uzor', { name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('nije slika') })
  await expect(page.locator('[data-greska=uzor]')).toHaveText(me.foto.format)
  await page.setInputFiles('#uzor', SLIKA)
  await expect(page.locator('[data-uzor-opis]')).toHaveText(me.foto.uzorIde)
  await expect(page.locator('[data-koja-red]')).toBeHidden()
  await axe(page)
  await page.click('[data-uzor-ukloni]')
  await expect(page.locator('[data-koja-red]')).toBeVisible()
  await page.setInputFiles('#uzor', SLIKA)
  await expect(page.locator('[data-uzor-slika]')).toBeVisible()
  await page.check('#saglasnost')
  await page.click('[data-napravi]')
  await expect(stanje(page, 'gotovo')).toContainText(me.foto.uzorNetacno)
  expect(poslato[0]?.tijelo).toContain('name="uzor"')
  expect(poslato[0]?.tijelo).not.toContain('name="kuhinja"')
  await expect(page.locator('[data-otvori]')).toBeHidden()
  // ista slika je već izabrana na sljedećoj stranici, a poslije toga se ne pamti
  await page.click('[data-u3d]')
  await expect(page).toHaveURL(/\/sa-slike$/)
  await expect(page.locator('[data-fajl-tekst]')).toHaveText(me.slk.druga)
  await page.reload()
  await expect(page.locator('[data-ostalo]').first()).not.toBeEmpty()
  await expect(page.locator('[data-fajl-tekst]')).toHaveText(me.slk.fajl)
})

test('server: čitanje slike traži saglasnost i ispravnu mjeru', async ({ request }) => {
  const origin = 'http://localhost:4671'
  const posalji = async (multipart: Record<string, string>) => {
    const r = await request.post('/api/prepoznaj', { headers: { origin }, multipart })
    return [r.status(), await r.json()]
  }
  expect(await posalji({ duzina: '300' })).toEqual([400, { greska: 'bez_saglasnosti' }])
  expect(await posalji({ saglasnost: 'da', duzina: '9000' })).toEqual([400, { greska: 'zahtjev' }])
  expect(await posalji({ saglasnost: 'da', slika: 'x' })).toEqual([422, { greska: 'losa_slika' }])
})
