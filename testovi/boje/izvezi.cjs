// Izveze kuhinje sa probne strane: istu geometriju, materijale, sobu, sunce i kameru, uz sliku uživo.
// PW=<folder sa playwright-core> node testovi/boje/izvezi.cjs tamna plava hrast
const { chromium } = require(process.env.PW ? `${process.env.PW}/playwright-core` : 'playwright-core')
const fs = require('node:fs')
const path = require('node:path')
const IZL = path.join(__dirname, 'izlaz')
;(async () => {
  fs.mkdirSync(IZL, { recursive: true })
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
  })
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  await p.goto(`${process.env.URL3D ?? 'http://localhost:4671'}/proba-3d`)
  await p.waitForFunction(() => window.__s, null, { timeout: 40000 })
  for (const id of process.argv.slice(2)) {
    const r = await p.evaluate(async (id) => {
      const k = structuredClone(window.__k.find((q) => q.id === id).kuhinja)
      k.izbor.ambijent = 'jutro'
      k.izbor.zid = 'zid-bijela'
      k.izbor.pod = 'pod-hrast'
      k.izbor.led = false
      await window.__s.postavi(k)
      const slika = window.__s.slikaj({ w: 640, h: 360, n: 32, tip: 'image/png', vjerno: true })
      const u = window.__s.unutra()
      const skup = {}
      u.kuh.updateMatrixWorld(true)
      u.kuh.traverseVisible((o) => {
        if (!o.isMesh || o.userData.posebno) return
        const m = o.material
        skup[m.name] ??= {
          boja: m.color.toArray(),
          hrap: m.roughness,
          metal: m.metalness,
          odsjaj: m.specularIntensity,
          providno: m.transparent ? m.opacity : 1,
          slika: m.map?.image?.src?.split('/').pop() ?? null,
          preslikano: m.map?.wrapS === 1002,
          poz: [],
          nor: [],
          uv: [],
        }
        const s = skup[m.name]
        const e = o.matrixWorld.elements
        const g = o.geometry.attributes
        const [P, N, T] = [g.position.array, g.normal.array, g.uv.array]
        for (let i = 0; i < P.length; i += 3) {
          const [x, y, z, a, b, c] = [P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2]]
          s.poz.push(
            e[0] * x + e[4] * y + e[8] * z + e[12],
            e[1] * x + e[5] * y + e[9] * z + e[13],
            e[2] * x + e[6] * y + e[10] * z + e[14],
          )
          s.nor.push(e[0] * a + e[4] * b + e[8] * c, e[1] * a + e[5] * b + e[9] * c, e[2] * a + e[6] * b + e[10] * c)
        }
        for (const v of T) s.uv.push(v)
      })
      const zaokruzi = (n) => Math.round(n * 1e5) / 1e5
      for (const s of Object.values(skup)) for (const q of ['poz', 'nor', 'uv']) s[q] = s[q].map(zaokruzi)
      return {
        slika,
        opis: { soba: u.soba, sunce: u.sunce, izlaganje: u.izlaganje, kamera: u.kamera('cijela', 640 / 360), skup },
      }
    }, id)
    fs.writeFileSync(path.join(IZL, `${id}-uzivo.png`), Buffer.from(r.slika.split(',')[1], 'base64'))
    fs.writeFileSync(path.join(IZL, `${id}.json`), JSON.stringify(r.opis))
    console.log(id, Object.keys(r.opis.skup).length, 'materijala')
  }
  await b.close()
})().catch((e) => {
  console.error('PAD', e.message)
  process.exit(1)
})
