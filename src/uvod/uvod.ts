// Uvod: skrol vodi kroz pet kadrova na jednom platnu. Samo se konac na početku odapinje sam, po vremenu.
import { type Cetvorka, crtezi, type Format, izmedju, mix, POLOZAJ, st, type Tacka, USPRAVNO } from './crtez.ts'

type Slika = 'prazno' | 'zidna' | 'detalj' | 'vece' | 'jutro'
type Prah = { u: number; d: number; a: number; s: number; vx: number; vy: number }

const glatko = (t: number) => t * t * (3 - 2 * t)
const usporava = (t: number) => 1 - (1 - t) ** 3
const TOPLO = [255, 236, 204]
/** Koliko traje odapinjanje konca i koliko poslije njega pada prah. */
const KONAC = 900
const PRAH = 1900
/** Skrol se prati sa malim zaostatkom, isto brzo na svakom ekranu. */
const ZAOSTATAK = 96

const ucitaj = async (adresa: string) => {
  const i = new Image()
  i.src = adresa
  await i.decode()
  return i
}
const zrna = (n: number): Prah[] => {
  let s = 7
  const r = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  return Array.from({ length: n }, () => ({
    u: r(),
    d: (r() + r() - 1) * (r() < 0.3 ? 2.2 : 0.8),
    a: 0.15 + r() * 0.6,
    s: 0.7 + r() * 1.3,
    vx: r() - 0.5,
    vy: r() * 0.3,
  }))
}

export type Uvod = {
  odjeljak: HTMLElement
  kadar: HTMLElement
  platno: HTMLCanvasElement
  /** Dužina zida na slici, ispisana na jeziku strane. */
  mjera: string
  kreda: string
  /** Javlja se pri svakoj promjeni, od 0 do 1. */
  naPromjenu(p: number): void
}

export function pokreniUvod({ odjeljak, kadar, platno, mjera, kreda, naPromjenu }: Uvod) {
  const X = platno.getContext('2d', { alpha: false })
  if (!X) return
  const upit = matchMedia(USPRAVNO)
  const pismo = getComputedStyle(document.body).fontFamily
  const plava = [1, 3, 5].map((i) => Number.parseInt(kreda.slice(i, i + 2), 16))
  const prah = zrna(420)

  let format: Format = 'siroko'
  let G = crtezi.siroko
  let slike: Partial<Record<Slika, HTMLImageElement>> = {}
  let [W, H, sirina, visina, lijevo, gore] = [1, 1, 1, 1, 0, 0]
  let p = 0
  let cilj = 0
  let pocetak = 0
  let radi = false
  let prosli = 0

  // ---------- slika u okviru, uvećana oko jedne tačke ----------
  let zum = 1
  let okoX = 0.5
  const T = ([x, y]: Tacka): [number, number] => {
    const [u, v] = [lijevo + okoX * sirina, gore + 0.5 * visina]
    return [u + (lijevo + x * sirina - u) * zum, v + (gore + y * visina - v) * zum]
  }
  const slikaj = (i: HTMLImageElement | undefined, providnost = 1) => {
    if (!i || providnost <= 0) return
    const [x, y] = T([0, 0])
    X.globalAlpha = providnost
    X.drawImage(i, x, y, sirina * zum, visina * zum)
    X.globalAlpha = 1
  }
  const putanja = (tacke: Cetvorka, sire = 0) => {
    X.beginPath()
    tacke.forEach(([a, b], i) => {
      const [x, y] = T([a + (i === 0 || i === 3 ? -sire : sire), b + (i < 2 ? sire : -sire)])
      if (i) X.lineTo(x, y)
      else X.moveTo(x, y)
    })
    X.closePath()
  }
  const uIsjecku = (isjeci: () => void, crtaj: () => void) => {
    X.save()
    isjeci()
    X.clip()
    crtaj()
    X.restore()
  }
  const uTraci = (y: number, h: number, crtaj: () => void) =>
    uIsjecku(() => {
      X.beginPath()
      X.rect(0, y, W, h)
    }, crtaj)

  // ---------- 1. linija ----------
  const naLiniji = (u: number) => T(izmedju(G.linija[0], G.linija[1], u))
  /** Koliko je zategnut konac odmaknut od zida, u tački u. */
  const odmak = (k: number, u: number) => {
    if (k >= 1) return 0
    const najvise = H * 0.035
    if (k < 0.42) return -najvise * usporava(k / 0.42) * (u < 0.42 ? u / 0.42 : (1 - u) / 0.58)
    const j = (k - 0.42) / 0.58
    return -najvise * Math.exp(-j * 6) * Math.cos(j * 46) * Math.sin(Math.PI * u)
  }
  const linija = (k: number, providnost: number) => {
    if (providnost <= 0) return
    X.globalAlpha = providnost
    X.strokeStyle = X.fillStyle = kreda
    X.lineCap = 'round'
    X.lineWidth = format === 'telefon' ? 2.4 : 3.2
    X.beginPath()
    for (let i = 0; i <= 90; i++) {
      const [x, y] = naLiniji(i / 90)
      if (i) X.lineTo(x, y + odmak(k, i / 90))
      else X.moveTo(x, y)
    }
    X.stroke()
    if (k >= 0.42) {
      const ostaje = Math.min(1, (k - 0.42) / 0.2)
      const pada = k - 0.42
      prah.forEach((z, i) => {
        const [x, y] = naLiniji(z.u)
        X.globalAlpha = providnost * z.a * ostaje
        X.fillRect(x, y + z.d * 5, z.s, z.s)
        if (i % 3 || k >= 1.9) return
        X.globalAlpha = providnost * Math.max(0, 0.5 * z.a * (1 - pada / 1.4))
        X.fillRect(x + z.vx * pada * 60, y + z.d * 10 + (z.vy * pada + 0.55 * pada * pada) * 70, z.s * 1.3, z.s * 1.3)
      })
    }
    X.globalAlpha = 1
  }

  // ---------- 2. crtež i mjere ----------
  const crtez = (koliko: number, naMjesto: number, puno: number) => {
    X.strokeStyle = kreda
    X.lineWidth = 1.6
    X.lineJoin = 'round'
    for (const e of G.plohe) {
      const k = st(e.crta * 0.62, e.crta * 0.62 + 0.38, koliko)
      const vidi = 1 - st(e.puni + 0.18, e.puni + 0.34, puno)
      if (k <= 0 || vidi <= 0) continue
      const tacke = e.n.map((t, i) => izmedju(t, e.t[i] as Tacka, naMjesto)) as unknown as Cetvorka
      const obim = tacke.reduce((s, t, i) => {
        const [a, b] = [T(t), T(tacke[(i + 1) % 4] as Tacka)]
        return s + Math.hypot(b[0] - a[0], b[1] - a[1])
      }, 0)
      X.globalAlpha = vidi
      X.setLineDash([obim * glatko(k), obim])
      putanja(tacke)
      X.stroke()
    }
    X.setLineDash([])
    X.globalAlpha = 1
  }
  const mjere = (providnost: number, koliko: number) => {
    const slovo = format === 'telefon' ? 14 : 16
    const [[ax, ay], [bx]] = [T(G.kota[0]), T(G.kota[1])]
    X.globalAlpha = providnost
    X.strokeStyle = X.fillStyle = kreda
    X.lineWidth = 1.4
    X.beginPath()
    X.moveTo(ax, ay)
    X.lineTo(bx, ay)
    for (const x of [ax, bx]) {
      X.moveTo(x, ay - 7)
      X.lineTo(x, ay + 7)
    }
    X.stroke()
    X.textAlign = 'center'
    X.textBaseline = 'alphabetic'
    X.font = `600 ${slovo}px ${pismo}`
    X.fillText(mjera, (ax + bx) / 2, ay - 9)
    X.globalAlpha = providnost * st(0.35, 0.7, koliko)
    X.font = `600 ${slovo - 2}px ${pismo}`
    for (const s of G.sirine) {
      const [x, y] = T([s.x, s.y])
      X.fillText(String(s.cm), x, y + slovo + 5)
    }
    X.globalAlpha = 1
  }

  // ---------- 3. materijal puni crtež ----------
  const puni = (koliko: number) => {
    if (koliko <= 0) return
    for (const e of G.plohe) {
      const k = usporava(st(e.puni, e.puni + 0.34, koliko))
      if (k <= 0) continue
      const [a, b, c, d] = e.t
      // malo šire od fronta, da se u žlijebu ne vidi bijeli zid
      uIsjecku(
        () => putanja([a, b, izmedju(b, c, k), izmedju(a, d, k)], 0.0045),
        () => slikaj(slike.zidna),
      )
    }
    const ploca = st(0.52, 0.8, koliko)
    if (ploca > 0)
      uIsjecku(
        () => putanja(G.ploca, 0.002),
        () => slikaj(slike.zidna, glatko(ploca)),
      )
    slikaj(slike.zidna, glatko(st(0.82, 1, koliko)))
  }
  const izbliza = () => {
    const i = slike.detalj
    if (!i) return
    const k = Math.max(W / i.width, H / i.height) * mix(1.09, 1, st(0.56, 0.74, p))
    const [w, h] = [i.width * k, i.height * k]
    X.drawImage(i, (W - w) * (format === 'telefon' ? 0.62 : 0.5), (H - h) / 2, w, h)
  }

  // ---------- 4. i 5. veče, pa jutro ----------
  const svjetlo = (koliko: number, v: number) => {
    const povuci = glatko(st(0, 0.34, koliko))
    const otvori = glatko(st(0.3, 1, koliko))
    const pali = st(0.45, 1, koliko)
    const gasi = st(0.75, 0.8, v)
    const [[ax, y], [bx]] = [T(G.led[0]), T(G.led[1])]
    if (otvori > 0) {
      const g = y * (1 - otvori)
      uTraci(g, y + (H - y) * otvori - g, () => {
        slikaj(slike.vece)
        slikaj(slike.jutro, glatko(st(0.86, 0.955, v)))
      })
    }
    if (gasi >= 1) return
    const [a, b] = [mix(0, ax, glatko(pali)), mix(W, bx, glatko(pali))]
    X.save()
    X.globalAlpha = 1 - gasi
    X.lineCap = 'butt'
    X.shadowColor = 'rgba(255,214,150,.9)'
    X.shadowBlur = 26 * pali
    X.strokeStyle = `rgb(${plava.map((c, i) => Math.round(mix(c, TOPLO[i] as number, glatko(pali)))).join()})`
    X.lineWidth = mix(4, 3, pali)
    X.beginPath()
    X.moveTo(a, y)
    X.lineTo(mix(a, b, povuci), y)
    X.stroke()
    X.restore()
  }

  function crtaj() {
    if (!X || !slike.prazno) return
    // kadar čija slika još nije stigla čeka na prethodnom
    const v = Math.min(p, slike.vece ? 1 : slike.detalj ? 0.679 : slike.zidna ? 0.549 : 0.335)
    const konac = Math.min(2, (performance.now() - pocetak) / KONAC)
    const koliko = st(0.1, 0.3, v)
    const puno = st(0.34, 0.52, v)
    const detalj = st(0.55, 0.62, v)
    const pali = st(0.68, 0.75, v)
    okoX = format === 'telefon' ? 0.5 : 0.62
    zum = v < 0.68 ? mix(1, 1.1, glatko(st(0.12, 0.55, v))) : mix(1.1, 1, glatko(st(0.8, 1, v)))
    if (format === 'telefon') zum = 1 + (zum - 1) * 0.5

    if (pali < 1 && detalj < 1) {
      slikaj(slike.prazno)
      puni(puno)
      if (koliko > 0 && puno < 0.98) crtez(koliko, glatko(st(0.27, 0.37, v)), puno)
      linija(konac, 1 - st(0.86, 1, puno))
      const kota = st(0.02, 0.07, v) * (1 - st(0.3, 0.36, v))
      if (kota > 0 && konac >= 1) mjere(kota, koliko)
    }
    // plava linija prelazi preko slike i otvara sljedeću
    if (detalj > 0 && pali < 1) {
      const y = H * (1 - glatko(detalj))
      uTraci(y, H - y, izbliza)
      if (detalj < 1) {
        X.fillStyle = kreda
        X.fillRect(0, y - 2, W, 4)
      }
    }
    if (v >= 0.68) svjetlo(pali, v)
  }

  // ---------- skrol ----------
  const izmjeri = () => {
    const put = odjeljak.offsetHeight - kadar.offsetHeight
    cilj = put > 0 ? st(0, put, -odjeljak.getBoundingClientRect().top) : 1
  }
  const korak = (t: number) => {
    const dt = Math.min(64, t - prosli)
    prosli = t
    p += (cilj - p) * (1 - Math.exp(-dt / ZAOSTATAK))
    if (Math.abs(cilj - p) < 0.0003) p = cilj
    naPromjenu(p)
    crtaj()
    radi = p !== cilj || t - pocetak < PRAH
    if (radi) requestAnimationFrame(korak)
  }
  const kreni = () => {
    if (radi) return
    radi = true
    prosli = performance.now()
    requestAnimationFrame(korak)
  }
  const velicina = () => {
    const d = Math.min(devicePixelRatio, 2)
    W = platno.clientWidth
    H = platno.clientHeight
    if (!W || !H) return
    platno.width = Math.round(W * d)
    platno.height = Math.round(H * d)
    X.setTransform(d, 0, 0, d, 0, 0)
    X.imageSmoothingQuality = 'high'
    sirina = Math.max(W, H * G.omjer)
    visina = sirina / G.omjer
    lijevo = (W - sirina) * POLOZAJ[format]
    gore = (H - visina) / 2
    izmjeri()
    crtaj()
  }

  async function postavi() {
    const novi: Format = upit.matches ? 'telefon' : 'siroko'
    const nove: typeof slike = {}
    const uzmi = async (n: Slika) => {
      nove[n] = await ucitaj(`/slike/uvod/${n === 'detalj' ? n : `${novi}-${n}`}.webp`)
    }
    await uzmi('prazno')
    if (novi !== (upit.matches ? 'telefon' : 'siroko')) return
    const prvi = !slike.prazno
    format = novi
    G = crtezi[novi]
    slike = nove
    if (prvi) {
      pocetak = performance.now()
      izmjeri()
      p = cilj
    }
    velicina()
    platno.dataset.spremno = ''
    naPromjenu(p)
    kreni()
    // ostale slike redom kojim trebaju; ako neka ne stigne, uvod stane na prethodnoj
    for (const n of ['zidna', 'detalj', 'vece', 'jutro'] as const) {
      await uzmi(n)
      if (slike !== nove) return
      kreni()
    }
  }

  const pusti = () => postavi().catch(() => {}) // bez slika ostaju prva slika i tekst
  upit.addEventListener('change', pusti)
  new ResizeObserver(velicina).observe(platno)
  addEventListener(
    'scroll',
    () => {
      izmjeri()
      if (p !== cilj) kreni()
    },
    { passive: true },
  )
  pusti()
}
