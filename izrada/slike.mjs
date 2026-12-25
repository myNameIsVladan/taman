// Slike šest kuhinja za početnu i pregled, iz istog 3D-a koji vidi kupac.
// Prvo „pnpm build“ i pokrenut sajt na 4671, pa: node izrada/slike.mjs [kuhinja …]
import { mkdirSync, writeFileSync } from 'node:fs'
import { setTimeout as sacekaj } from 'node:timers/promises'
import { chromium } from '@playwright/test'

const NA_METAR = 300
const VISINA = 820
const PROBA = 4
const SVE = ['bijela', 'maslinasta', 'tamna', 'plava', 'hrast', 'orah']
const van = 'public/slike'
const samo = process.argv.slice(2)
for (const f of ['sest', 'cijela']) mkdirSync(`${van}/${f}`, { recursive: true })

/** Svaka kuhinja ima svoj pregledač, da grafička memorija ostane mala. Vraća null kad se 3D prekine. */
async function snimi(id) {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
  })
  try {
    const p = await (await b.newContext({ viewport: { width: 480, height: 320 } })).newPage()
    p.on('pageerror', (e) => console.log('greška', e.message))
    await p.goto(`http://localhost:4671/proba-3d?k=${id}`)
    await p.waitForFunction(() => window.__s, null, { timeout: 20_000 })
    return await p.evaluate(
      async ([id, m, h]) => {
        const s = window.__s
        const k = window.__k.find((x) => x.id === id).kuhinja
        const o = { n: 40, noc: 0, tip: 'image/webp', kvalitet: 0.86 }
        await s.postavi(k)
        // tamnoj više stoji veče, sa svjetlom ispod visećih
        const cijela = s.slikaj({ ...o, w: 1600, h: 900, noc: id === 'tamna' ? 0.5 : 0 })

        // sprijeda, dugim objektivom: širina slike prati dužinu zida
        const zid = k.nizovi.find((n) => n.mjesto === 0)
        const w = Math.round((zid.duzina / 100 + 0.15) * m)
        const x = (zid.pocetak + zid.duzina / 2) / 100
        const [y, d] = [h / m / 2 - 0.13, 14.4]
        const fov = (2 * Math.atan(h / m / 2 / d) * 180) / Math.PI
        // svih šest pod istim svjetlom: duboka soba sa velikim prozorom lijevo
        const lijevi = k.nizovi.find((n) => n.mjesto === 3)
        const od = lijevi ? lijevi.pocetak + lijevi.duzina + 15 : 55
        const prozor = { vrsta: 'prozor', zid: 3, od, sirina: 440, parapet: 0, visina: 248 }
        await s.postavi({
          ...k,
          prostor: { ...k.prostor, dubina: 720 },
          otvori: [...k.otvori.filter((x) => x.zid === 0), prozor],
          nizovi: k.nizovi.filter((n) => n.mjesto === 0 || n.mjesto === 1 || n.mjesto === 3),
          izbor: { ...k.izbor, ambijent: 'jutro' },
        })
        const sest = s.slikaj({ ...o, w, h, kamera: { iz: [x, y, d + 0.6], u: [x, y, 0], fov } })
        const prekinuto = document.querySelector('#platno').getContext('webgl2').isContextLost()
        return prekinuto ? null : { cijela, sest }
      },
      [id, NA_METAR, VISINA],
    )
  } catch (e) {
    console.log(id, e.message.split('\n')[0])
    return null
  } finally {
    await b.close()
  }
}

for (const id of SVE.filter((x) => !samo.length || samo.includes(x))) {
  let slike = null
  for (let i = 0; i < PROBA && !slike; i++) {
    if (i) await sacekaj(6000)
    slike = await snimi(id)
  }
  if (!slike) {
    console.log(id, 'nije snimljena: grafička nema dovoljno memorije')
    process.exitCode = 1
    continue
  }
  for (const [f, u] of Object.entries(slike)) {
    const d = Buffer.from(u.split(',')[1], 'base64')
    writeFileSync(`${van}/${f}/${id}.webp`, d)
    console.log(f, id, Math.round(d.length / 1024), 'KB')
  }
}
