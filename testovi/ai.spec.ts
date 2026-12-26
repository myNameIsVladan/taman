// US8 i US9 na ekranu. Odgovori servera su lažni: testovi nikad ne zovu OpenAI.
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, type Route, test } from '@playwright/test'
import { kuhinje } from '../src/firma/kuhinje/index.ts'
import { cijena } from '../src/kuhinja/cijena.ts'
import { zapisi } from '../src/kuhinja/link.ts'
import type { Kuhinja } from '../src/kuhinja/model.ts'
import { procitajJpeg } from '../src/ponasanje/jpeg.ts'
import { me } from '../src/tekst/me.ts'

const SLIKA = 'public/slike/ai/ai-prije.webp'
const orah = kuhinje.find((k) => k.id === 'orah')?.kuhinja as Kuhinja
const bez3d = (page: Page) =>
  page.addInitScript(() => {
    const staro = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, v: string, ...o: unknown[]) {
      return /webgl/.test(v) ? null : (staro as (...x: unknown[]) => unknown).call(this, v, ...o)
    } as typeof staro
  })
type Odg = [status: number, tijelo: object]
/** Sve rute AI-ja su presječene; nepredviđen poziv pada. */
const lazni = async (page: Page, o: { stanje?: object; slika?: Odg; savjetnik?: (r: Route) => Odg }) => {
  await page.route('**/api/**', async (r) => {
    const put = new URL(r.request().url()).pathname
    const [status, json] =
      put === '/api/stanje'
        ? [200, { slike: 2, poruke: 10, citanja: 5, ukljuceno: true, ...o.stanje }]
        : put === '/api/slika' && o.slika
          ? o.slika
          : put === '/api/savjetnik' && o.savjetnik
            ? o.savjetnik(r)
            : [500, {}]
    await r.fulfill({ status, json })
  })
}
const b64 = async () => (await import('node:fs')).readFileSync('public/slike/ai/ai-poslije.webp').toString('base64')
const stanje = (page: Page, s: string) => page.locator(`[data-stanje=${s}]`)
const axe = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

test('fotografija: bez saglasnosti se ne šalje, a slika stiže uz original', async ({ page }) => {
  await bez3d(page)
  await lazni(page, { slika: [200, { slika: await b64(), preostalo: 1 }] })
  let poslato: Buffer | null = null
  page.on('request', (r) => {
    if (r.url().endsWith('/api/slika')) poslato = r.postDataBuffer()
  })
  await page.goto(`/sa-slike#k=${zapisi(orah)}`)
  await expect(page.locator('[data-ostalo]').first()).toHaveText('Danas vam je ostalo: slika 2, pretvaranja u 3D 5.')
  await expect(page.locator('[data-mjesto=kuhinja] [data-sada]')).toContainText('iz konfiguratora: orah')
  await axe(page)
  await page.setInputFiles('#zid', SLIKA)
  await expect(page.locator('[data-mjesto=zid] [data-fajl-tekst]')).toHaveText(me.slk.zidDrugi)
  await page.click('[data-dalje]')
  await expect(page.locator('[data-greska=saglasnost]')).toHaveText(me.foto.faliSaglasnost)
  expect(poslato).toBeNull()
  await page.check('#saglasnost')
  await page.click('[data-dalje]')
  await expect(stanje(page, 'gotovo')).toBeVisible()
  await expect(stanje(page, 'gotovo')).toContainText(me.foto.aiOznaka)
  await expect(stanje(page, 'gotovo')).toContainText('slika 1,')
  // obje slike se vide i poklapaju se
  const mjere = await page
    .locator('[data-pp] img')
    .evaluateAll((l) => l.map((e) => [(e as HTMLImageElement).naturalWidth, e.getBoundingClientRect().height]))
  expect(mjere[0]?.[0]).toBe(1536)
  expect(Math.abs((mjere[0]?.[1] ?? 0) - (mjere[1]?.[1] ?? 9))).toBeLessThan(2)
  // poslato je: mali JPEG bez skrivenih podataka
  const t = poslato as unknown as Buffer
  const od = t.indexOf(Buffer.from([0xff, 0xd8, 0xff]))
  expect(procitajJpeg(new Uint8Array(t.subarray(od)))).toEqual({ sirina: 1536, visina: 1024, skriveno: false })
  await axe(page)
})

test('fotografija: razlog kad ne uspije, pa ponovo', async ({ page }) => {
  await bez3d(page)
  await lazni(page, { slika: [422, { greska: 'nije_soba' }] })
  await page.goto('/sa-slike')
  await page.setInputFiles('#zid', { name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('nije slika') })
  await expect(page.locator('[data-greska=zid]')).toHaveText(me.foto.format)
  // ikona se odbija, a umanjena slika iz pretrage prolazi uz napomenu
  const tacka = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  await page.setInputFiles('#zid', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from(tacka, 'base64') })
  await expect(page.locator('[data-greska=zid]')).toContainText('samo 1 × 1 tačaka')
  await page.setInputFiles('#zid', 'public/slike/uzorci/antracit.webp')
  await expect(page.locator('[data-greska=zid]')).toContainText('300 × 200')
  await expect(page.locator('[data-mjesto=zid] [data-fajl-tekst]')).toHaveText(me.slk.zidDrugi)
  await page.setInputFiles('#zid', SLIKA)
  await page.check('#saglasnost')
  await page.click('[data-dalje]')
  await expect(page.locator('[data-razlog]')).toHaveText(me.foto.nijeProstor)
  await expect(stanje(page, 'greska')).toContainText(me.foto.neRacuna)
  await page.locator('[data-stanje=greska] [data-izbor]').click()
  await expect(stanje(page, 'izbor')).toBeVisible()
})

for (const [ime, s, naslov] of [
  ['dnevni limit', { slike: 0, kada: '2020-01-01' }, me.foto.dosta],
  ['mjesečni limit', { mjesecni: true, kada: '2099-01-01' }, me.foto.mjesec],
  ['bez ključa', { ukljuceno: false }, me.foto.iskljuceno],
] as const)
  test(`fotografija, ${ime}: gotov tekst zahtjeva`, async ({ page }) => {
    await bez3d(page)
    await lazni(page, { stanje: s })
    await page.goto('/sa-slike')
    await expect(page.locator('[data-ostalo]').first()).not.toBeEmpty()
    await page.setInputFiles('#zid', SLIKA)
    // bez AI-ja se ništa ne šalje, pa ni saglasnost ne treba
    await page.click('[data-dalje]')
    await expect(stanje(page, 'limit')).toBeVisible()
    await expect(stanje(page, 'limit').locator('h2')).toHaveText(naslov)
    if (ime === 'mjesečni limit') await expect(page.locator('[data-limit-opis]')).toContainText('od 1. 1. 2099')
    const z = await page.inputValue('#zahtjev')
    expect(z).toContain('orah')
    expect(z).not.toMatch(/[{}]|undefined/)
    await axe(page)
  })

test('savjetnik: prijedlog postaje kuhinja jednim dodirom', async ({ page }) => {
  await bez3d(page)
  const nova = { ...orah, izbor: { ...orah.izbor, boja: 'maslina', bojaGore: 'maslina' } }
  const c = cijena(nova)
  let zadnji: { poruke: { ko: string; tekst: string }[] } | null = null
  await lazni(page, {
    savjetnik(r) {
      zadnji = r.request().postDataJSON()
      const prijedlozi = [{ naziv: 'Mirna zelena', razlog: 'Mat lak.', zapis: zapisi(nova), cijena: [c.od, c.do] }]
      return [200, { tekst: 'Evo jedne.', prijedlozi, preostalo: 9 }]
    },
  })
  await page.goto('/napravite?od=orah')
  await page.click('[data-savjet]')
  await expect(page.locator('#savjet')).toBeVisible()
  await expect(page.locator('[data-s-ostalo]')).toHaveText('Još 10 poruka danas.')
  await page.click('[data-primjer] >> nth=1')
  await expect(page.locator('.prij')).toContainText('Mirna zelena')
  await expect(page.locator('[data-s-ostalo]')).toHaveText('Još 9 poruka danas.')
  await page.click('.prij summary')
  await expect(page.locator('.prij dl')).toContainText('Orah → Maslinasta')
  await axe(page)
  await page.click('.prij .dug')
  await expect(page.locator('[data-polje=boja] [data-v=maslina]')).toHaveAttribute('aria-checked', 'true')
  await expect(page).toHaveURL((u) => u.hash === `#k=${zapisi(nova)}`)
  const cijenaPrijedloga = await page.locator('.prij .c b').textContent()
  expect(await page.textContent('[data-cijena]')).toBe(cijenaPrijedloga)
  // sljedeća poruka nosi i razgovor do sada
  if (await page.locator('#savjet').isHidden()) await page.click('[data-savjet]')
  await page.fill('#poruka', 'A povoljnija?')
  await page.press('#poruka', 'Enter')
  await expect(page.locator('.prij')).toHaveCount(2)
  expect((zadnji as unknown as { poruke: { ko: string }[] }).poruke.map((p) => p.ko)).toEqual([
    'kupac',
    'savjetnik',
    'kupac',
  ])
  await page.keyboard.press('Escape')
  await expect(page.locator('#savjet')).toBeHidden()
  await expect(page.locator('[data-savjet]')).toBeFocused()
})

test('savjetnik: greška vraća poruku, limit nudi četiri koraka', async ({ page }) => {
  await bez3d(page)
  let n = 0
  await lazni(page, {
    savjetnik: () => (n++ ? [429, { greska: 'dnevni_limit', kada: '2020-01-01' }] : [503, { greska: 'ai_nedostupan' }]),
  })
  await page.goto('/napravite')
  await page.click('[data-savjet]')
  await page.fill('#poruka', 'Topla kuhinja')
  await page.press('#poruka', 'Enter')
  await expect(page.locator('[data-poruke]')).toContainText(me.sav.nedostupno)
  await expect(page.locator('#poruka')).toHaveValue('Topla kuhinja')
  await page.press('#poruka', 'Enter')
  await expect(page.locator('[data-poruke]')).toContainText('Ponovo možete sutra.')
  await expect(page.locator('[data-poruke] a')).toHaveAttribute('href', /^\/koraci#k=/)
  await expect(page.locator('#poruka')).toBeDisabled()
})

test('privatnost je u podnožju na oba jezika', async ({ page }) => {
  for (const [put, h1] of [
    ['', me.priv.glava],
    ['/en', 'What happens to your data'],
  ] as const) {
    await page.goto(`${put}/kako-radimo`)
    await page.click(`footer a[href="${put}/privatnost"]`)
    await expect(page.locator('h1')).toHaveText(h1)
    await axe(page)
  }
})

test('server: bez saglasnosti i sa tuđeg sajta ne prolazi', async ({ request }) => {
  const origin = 'http://localhost:4671'
  const multipart = { zapis: zapisi(orah) }
  const bez = await request.post('/api/slika', { headers: { origin }, multipart })
  expect([bez.status(), await bez.json()]).toEqual([400, { greska: 'bez_saglasnosti' }])
  const tudji = await request.post('/api/savjetnik', { headers: { origin: 'https://primjer.me' }, data: {} })
  expect(tudji.status()).toBe(400)
  const losa = await request.post('/api/slika', {
    headers: { origin },
    multipart: {
      ...multipart,
      saglasnost: 'da',
      fotografija: { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') },
    },
  })
  expect([losa.status(), await losa.json()]).toEqual([422, { greska: 'losa_slika' }])
  const s = await request.get('/api/stanje')
  expect(s.headers()['cache-control']).toBe('no-store')
  expect(Object.keys(await s.json())).toEqual(expect.arrayContaining(['slike', 'poruke', 'ukljuceno']))
})
