// Slika kuhinje na zid kupca i kuhinja sa slike u 3D (US8, US11). Odgovori servera su lažni.
import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { kuhinje } from '../src/firma/kuhinje/index.ts'
import { zapisi } from '../src/kuhinja/link.ts'
import type { Kuhinja } from '../src/kuhinja/model.ts'
import { procitajJpeg } from '../src/ponasanje/jpeg.ts'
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

const procitana: Odg = [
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
]
const napravljena = (): Odg => [
  200,
  { slika: readFileSync('public/slike/ai/ai-poslije.webp').toString('base64'), preostalo: 1 },
]

test('samo kuhinja: slika u našem prostoru, pa 3D, kaže šta je približno i otvara se u konfiguratoru', async ({
  page,
}) => {
  const poslato = await priprema(page, { '/api/slika': napravljena(), '/api/prepoznaj': procitana })
  await page.goto('/kuhinje')
  await page.click('.sa-sl a')
  await expect(page.locator('h1')).toHaveText(me.slk.glava)
  await axe(page)
  await expect(page.locator('#saglasnost')).toBeHidden()
  await page.setInputFiles('#kuhinja', SLIKA)
  await expect(page.locator('[data-ishod]')).toHaveText(me.slk.ishod.kuhinja)
  await page.fill('#duzina', '12')
  await page.click('[data-dalje]')
  await expect(page.locator('[data-greska=saglasnost]')).toHaveText(me.foto.faliSaglasnost)
  await page.check('#saglasnost')
  await page.click('[data-dalje]')
  await expect(page.locator('[data-greska=duzina]')).toHaveText(me.slk.losaDuzina)
  await axe(page)
  expect(poslato).toHaveLength(0)
  await page.fill('#duzina', '3,6 m')
  await page.click('[data-dalje]')
  await expect(stanje(page, 'gotovo')).toContainText(me.slk.uNasem)
  expect(poslato.map((p) => p.put)).toEqual(['/api/slika'])
  expect(poslato[0]?.tijelo).toContain('name="fotografija"')
  expect(poslato[0]?.tijelo).toContain('name="uzor"')
  await axe(page)
  await page.click('[data-stanje=gotovo] [data-u3d]')
  await expect(stanje(page, 'u3d')).toBeVisible()
  expect(poslato[1]?.tijelo).toMatch(/name="duzina"\s+360\s/)
  await expect(page.locator('[data-napomene] li')).toHaveCount(3)
  await expect(page.locator('[data-napomene]')).toContainText('Nemamo isto, pa smo uzeli najbliže')
  await expect(page.locator('[data-procitano]')).toContainText('€')
  await expect(stanje(page, 'u3d').locator('[data-na-sliku]')).toBeVisible()
  await axe(page)
  await page.click('[data-otvori]')
  await expect(page).toHaveURL((u) => u.pathname === '/napravite' && u.hash === `#k=${zapisi(plava)}`)
})

test('bez ijedne slike i bez 3D-a na uređaju: mjere i cijena, bez AI-ja', async ({ page }) => {
  const poslato = await priprema(page, {}, { ukljuceno: false })
  await page.goto('/sa-slike')
  await expect(page.locator('[data-ishod]')).toHaveText(me.slk.ishod.nista)
  await page.fill('#duzina', '3,6')
  await page.click('[data-dalje]')
  await expect(page.locator('[data-procitano]')).toContainText('3,60 m')
  await expect(page.locator('[data-napomene] li')).toHaveCount(0)
  await expect(page.locator('[data-lijeva]')).toBeHidden()
  await axe(page)
  expect(poslato).toHaveLength(0)
})

test('samo zid: slika, pa 3D naše kuhinje bez čitanja, i nazad na sliku', async ({ page }) => {
  const poslato = await priprema(page, { '/api/slika': napravljena() })
  await page.goto('/sa-slike')
  await page.setInputFiles('#zid', SOBA)
  await page.check('#saglasnost')
  await page.click('[data-dalje]')
  await expect(stanje(page, 'gotovo')).toContainText(me.foto.netacno)
  await page.click('[data-stanje=gotovo] [data-u3d]')
  await expect(page.locator('[data-napomene]')).toContainText('Dužinu zida niste upisali')
  await expect(page.locator('[data-napomene]')).toContainText(me.slk.soba)
  await expect(page.locator('[data-slicna]')).toBeHidden()
  expect(poslato.map((p) => p.put)).toEqual(['/api/slika'])
  await axe(page)
  await page.click('[data-stanje=u3d] [data-na-sliku]')
  await expect(stanje(page, 'gotovo')).toBeVisible()
})

test('zid i kuhinja: slika kupca ide umjesto naše, a 3D čita napravljenu sliku', async ({ page }) => {
  const odgovori: Record<string, Odg> = {
    '/api/slika': napravljena(),
    '/api/prepoznaj': [422, { greska: 'nije_kuhinja' }],
  }
  const poslato = await priprema(page, odgovori)
  await page.goto('/sa-slike')
  await page.setInputFiles('#zid', SOBA)
  await page.setInputFiles('#kuhinja', { name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('nije slika') })
  await expect(page.locator('[data-greska=kuhinja]')).toHaveText(me.foto.format)
  await page.setInputFiles('#kuhinja', SLIKA)
  await expect(page.locator('[data-ishod]')).toHaveText(me.slk.ishod.oboje)
  await expect(page.locator('[data-promijenite]')).toBeHidden()
  await page.click('[data-mjesto=kuhinja] [data-ukloni]')
  await expect(page.locator('[data-ishod]')).toHaveText(me.slk.ishod.zid)
  await expect(page.locator('[data-promijenite]')).toBeVisible()
  await page.setInputFiles('#kuhinja', SLIKA)
  await expect(page.locator('[data-ishod]')).toHaveText(me.slk.ishod.oboje)
  await page.check('#saglasnost')
  await page.click('[data-dalje]')
  await expect(stanje(page, 'gotovo')).toContainText(me.foto.uzorNetacno)
  expect(poslato[0]?.tijelo).toContain('name="uzor"')
  expect(poslato[0]?.tijelo).not.toContain('name="kuhinja"')
  // kad čitanje ne uspije, slika ostaje
  await page.click('[data-stanje=gotovo] [data-u3d]')
  await expect(page.locator('[data-razlog]')).toHaveText(me.slk.nijeKuhinja)
  await page.click('[data-stanje=greska] [data-na-sliku]')
  odgovori['/api/prepoznaj'] = procitana
  await page.click('[data-stanje=gotovo] [data-u3d]')
  await expect(stanje(page, 'u3d')).toContainText(me.slk.aiSlika)
  // poslata je napravljena slika (1536 × 1024), a ne slika kuhinje (16 : 9)
  const t = Buffer.from(poslato[2]?.tijelo ?? '', 'latin1')
  const jpeg = procitajJpeg(new Uint8Array(t.subarray(t.indexOf(Buffer.from([0xff, 0xd8, 0xff])))))
  expect(jpeg).toMatchObject({ sirina: 1536, visina: 1024 })
})

test('klik dok se slika još priprema čeka sliku, i šalje se samo jednom', async ({ page }) => {
  await page.addInitScript(() => {
    const pravi = window.createImageBitmap.bind(window) as (...a: unknown[]) => Promise<ImageBitmap>
    window.createImageBitmap = (async (...a: unknown[]) => {
      await new Promise((g) => setTimeout(g, 1200))
      return pravi(...a)
    }) as typeof window.createImageBitmap
  })
  const poslato = await priprema(page, { '/api/slika': [503, { greska: 'ai_nedostupan' }] })
  await page.goto('/sa-slike')
  await page.setInputFiles('#zid', SOBA)
  await expect(page.locator('#saglasnost')).toBeVisible()
  await page.check('#saglasnost')
  // slika kuhinje koja se još priprema mora da ode uz sobu
  await page.setInputFiles('#kuhinja', SLIKA)
  await page.click('[data-dalje]')
  await page.click('[data-dalje]')
  await expect(stanje(page, 'greska')).toBeVisible()
  expect(poslato).toHaveLength(1)
  expect(poslato[0]?.tijelo).toContain('name="uzor"')
})

test('potrošena čitanja: piše kada može i nudi četiri koraka', async ({ page }) => {
  await priprema(page, {}, { slike: 0, citanja: 0, kada: '2020-01-01' })
  await page.goto('/en/sa-slike')
  await expect(page.locator('[data-ostalo]').first()).toContainText('conversions to 3D 0')
  await page.setInputFiles('#kuhinja', SLIKA)
  await page.click('[data-dalje]')
  await expect(stanje(page, 'limit')).toContainText('You can try again tomorrow.')
  await expect(page.locator('[data-koraci]')).toBeVisible()
  await expect(page.locator('#zahtjev')).toBeHidden()
  await axe(page)
})

test('potrošene slike, samo kuhinja: 3D i dalje radi', async ({ page }) => {
  const poslato = await priprema(page, { '/api/prepoznaj': procitana }, { slike: 0, kada: '2020-01-01' })
  await page.goto('/sa-slike')
  await expect(page.locator('[data-ostalo]').first()).toContainText('slika 0')
  await page.setInputFiles('#kuhinja', SLIKA)
  await page.check('#saglasnost')
  await page.click('[data-dalje]')
  await expect(stanje(page, 'limit')).toContainText('Ponovo možete sutra.')
  await expect(page.locator('#zahtjev')).toBeHidden()
  await axe(page)
  await page.click('[data-stanje=limit] [data-u3d]')
  await expect(stanje(page, 'u3d')).toContainText(me.slk.vasa)
  expect(poslato.map((p) => p.put)).toEqual(['/api/prepoznaj'])
})

test('naša kuhinja u našem prostoru: slika iz 3D-a, pa 3D i konfigurator @3d', async ({ page }) => {
  const poslato: string[] = []
  await page.route('**/api/**', (r) => {
    poslato.push(new URL(r.request().url()).pathname)
    return r.fulfill({ json: { slike: 0, poruke: 0, citanja: 0, ukljuceno: false } })
  })
  await page.goto('/sa-slike')
  await page.fill('#duzina', '3,6')
  await page.click('[data-dalje]')
  await expect(page.locator('[data-nasa-slika] img')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('[data-ai]')).toBeHidden()
  await expect(page.locator('[data-pp]')).toBeHidden()
  await axe(page)
  await page.click('[data-stanje=gotovo] [data-u3d]')
  await expect(page.locator('[data-procitano]')).toContainText('3,60 m')
  await expect(page.locator('[data-lijeva]')).toBeHidden()
  await page.click('[data-otvori]')
  await expect(page).toHaveURL(/\/napravite#k=/)
  expect(new Set(poslato)).toEqual(new Set(['/api/stanje']))
})

test('stara adresa vodi na novu i nosi kuhinju', async ({ page }) => {
  await priprema(page, {})
  await page.goto(`/en/fotografija#k=${zapisi(plava)}`)
  await expect(page).toHaveURL((u) => u.pathname === '/en/sa-slike' && u.hash === `#k=${zapisi(plava)}`)
  await expect(page.locator('[data-nacrt] svg')).toBeVisible()
  expect((await page.request.get('/x/fotografija')).status()).toBe(404)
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
