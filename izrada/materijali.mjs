// Slike materijala za stranicu „Materijali“: izbliza, na kuhinji i u ruci.
// Izbliza i u ruci su odobrene fotografije iz dizajna; na kuhinji se snima iz istog 3D-a.
// Pokrenut sajt na 4671, pa: node izrada/materijali.mjs [materijal …]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { chromium } from '@playwright/test'

// isti sharp koji Astro već koristi
const sharp = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))('sharp')

const ADRESA = process.env.SAJT ?? 'http://localhost:4671'
const IZ = 'specs/001-sajt/dizajn/prototip/web/slike'
const U = 'public/slike/materijali'
/** Fotografija, pa materijal po čijoj boji se prelije kad svoje fotografije nema. */
const FOTO = {
  orah: 'orah',
  hrast: 'hrast',
  plava: 'plava',
  maslina: 'maslina',
  antracit: 'tamna',
  kreda: 'kreda',
  kamen: 'kamen',
  travertin: 'travertin',
  tamni: 'tamni',
  dekor: 'dekor',
  'obloga-kamen': 'kamen',
  'obloga-travertin': 'travertin',
  'obloga-tamni': 'tamni',
  'obloga-dekor': 'dekor',
  plocice: 'plocice',
  'pod-hrast': 'pod',
  'pod-tamni': 'podtamni',
  'pod-sivi': ['pod', 'pod-hrast'],
  'zid-bijela': ['kreda', 'kreda'],
  'zid-pijesak': ['kreda', 'kreda'],
  'zid-siva': ['kreda', 'kreda'],
  'zid-zelena': ['kreda', 'kreda'],
}
/** Na kojoj kuhinji i iz kog ugla se materijal najbolje vidi. */
const NA = {
  boja: (id) => ({ k: 'orah', izbor: { boja: id, bojaGore: id } }),
  ploca: (id) => ({
    k: { kamen: 'orah', travertin: 'hrast', tamni: 'tamna', dekor: 'maslinasta' }[id],
    izbor: { ploca: id },
    pogled: 'izbliza',
  }),
  obloga: (id) => ({
    k: {
      'obloga-kamen': 'plava',
      'obloga-travertin': 'hrast',
      'obloga-tamni': 'tamna',
      'obloga-dekor': 'bijela',
      plocice: 'maslinasta',
    }[id],
    izbor: { obloga: id },
    noc: 1,
    pogled: 'izbliza',
  }),
  pod: (id) => ({ k: 'orah', izbor: { pod: id }, kamera: { iz: [4.9, 1.5, 6.2], u: [2.6, 0.35, 2.2], fov: 46 } }),
  zid: (id) => ({
    k: 'tamna',
    izbor: { zid: id, boja: 'kreda', bojaGore: 'kreda', ploca: 'dekor', obloga: 'plocice' },
  }),
}
const grupa = (id) =>
  id.startsWith('zid-')
    ? 'zid'
    : id.startsWith('pod-')
      ? 'pod'
      : id.startsWith('obloga-') || id === 'plocice'
        ? 'obloga'
        : ['kamen', 'travertin', 'tamni', 'dekor'].includes(id)
          ? 'ploca'
          : 'boja'

const trazeni = process.argv.slice(2)
const svi = Object.keys(FOTO).filter((id) => !trazeni.length || trazeni.includes(id))
for (const f of ['izbliza', 'ruka', 'kuhinja']) mkdirSync(`${U}/${f}`, { recursive: true })

const prosjek = async (f) => (await sharp(f).removeAlpha().stats()).channels.slice(0, 3).map((c) => c.mean)
/** Gdje je uzorak na fotografiji ruke: tamo se bijeli i tamni uzorak razlikuju. */
async function maska() {
  const [a, b] = await Promise.all(
    ['kreda', 'tamna'].map((x) =>
      sharp(`${IZ}/ruka-${x}.webp`).removeAlpha().raw().toBuffer({ resolveWithObject: true }),
    ),
  )
  return a.data.map((v, i) => Math.min(255, Math.max(0, Math.abs(v - b.data[i]) - 12) * 3))
}
let M = null
for (const id of svi) {
  const [foto, prema] = [FOTO[id]].flat()
  for (const [f, p] of [
    ['izbliza', 'uz'],
    ['ruka', 'ruka'],
  ]) {
    const { data, info } = await sharp(`${IZ}/${p}-${foto}.webp`)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    if (prema) {
      const [cilj, sad] = await Promise.all([
        prosjek(`public/slike/uzorci/${id}.webp`),
        prosjek(`public/slike/uzorci/${prema}.webp`),
      ])
      if (f === 'ruka') M ??= await maska()
      for (let i = 0; i < data.length; i++) {
        const udio = f === 'ruka' ? M[i] / 255 : 1
        data[i] = Math.min(255, data[i] * (1 + udio * (cilj[i % 3] / sad[i % 3] - 1)))
      }
    }
    await sharp(data, { raw: info }).webp({ quality: 82 }).toFile(`${U}/${f}/${id}.webp`)
  }
}

for (let i = 0; i < svi.length; i += 7) {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
  })
  const p = await b.newPage({ viewport: { width: 480, height: 320 } })
  await p.goto(`${ADRESA}/proba-3d?k=orah`)
  await p.waitForFunction(() => window.__s, null, { timeout: 40_000 })
  for (const id of svi.slice(i, i + 7)) {
    const u = await p.evaluate(async ({ k, izbor, ...o }) => {
      const n = window.__k.find((x) => x.id === k).kuhinja
      await window.__s.postavi({ ...n, izbor: { ...n.izbor, ...izbor } })
      return window.__s.slikaj({ n: 32, tip: 'image/webp', kvalitet: 0.84, w: 1200, h: 900, ...o })
    }, NA[grupa(id)](id))
    writeFileSync(`${U}/kuhinja/${id}.webp`, Buffer.from(u.split(',')[1], 'base64'))
  }
  await b.close()
}
console.log(svi.length, 'materijala')
