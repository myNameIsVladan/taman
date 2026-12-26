// 3D kuhinja: prima kuhinju, crta je u njenoj sobi i javlja šta je dodirnuto. Ne zna ništa o dugmadima ni o tekstu.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { jeVisok, type Kuhinja } from '../kuhinja/model.ts'
import { KROZ_STAKLO, svjetloDana, uDanu } from './dan.ts'
import { halton, napraviIzlaz } from './dotjerivanje.ts'
import { gradnjaZa, napraviNiz } from './elementi.ts'
import { spoji } from './geometrija.ts'
import { BEZ_RUBA, type Mjesto, type Pogled, pogledi, type Rub, uzElement } from './kamera.ts'
import type { Mape, ZahtjevMapa } from './mape.ts'
import {
  ALBEDO,
  BOJE_PODA,
  BOJE_ZIDA,
  napraviMaterijale,
  napraviVrijednosti,
  POD0,
  postaviOkvire,
  postaviSlojeve,
  type Teksture,
  ZID0,
} from './materijali.ts'
import { otvori, pomjeri, postaviNa, stanjeOd } from './otvaranje.ts'
import { DUB, kutije, type Okvir, OSTRVO_IZA, okviri, PLOCA_V, sobaOd, uSobu, vrhKuhinje } from './prostor.ts'
import { type Hod, korak, OCI, type Prostor, pocetak, type Smjer, slobodno, TIPKE } from './setnja.ts'
import { type ImeZida, napraviSobu } from './soba.ts'
import type { Nebo, Vektor } from './svjetlo.ts'

/** niz: redni broj u kuhinji; el: redni broj donjeg ili visećeg elementa u njemu, null za ploču i oblogu. */
export type Dodir = { niz: number; el: number | null; gore: boolean; dio: 'front' | 'ploca' | 'obloga' | null }
export type Projekcija = (niz: number, u: number, y: number, v: number) => [number, number, number]
export type Opcije = {
  putanja?: string
  dodir?: (d: Dodir | null) => void
  /** Poslije svakog pomjeranja kamere ili kuhinje: za plavu liniju i mjere preko slike. */
  prati?: (p: Projekcija) => void
  setnja?: (da: boolean) => void
  /** Izgubljen 3D: strana prelazi na slike i nacrt. */
  prekid?: () => void
  /** Skrivena scena koja samo pravi slike: ne crta sama i ne mijenja veličinu bez potrebe. */
  samoSlike?: boolean
  rub?: () => Rub
  slab?: boolean
  mirno?: boolean
}
export type Slika = {
  noc?: number
  pogled?: Pogled
  w?: number
  h?: number
  n?: number
  tip?: string
  kvalitet?: number
  prazno?: boolean
  otvoreno?: boolean
  /** Sunce pune jačine i u tamnoj sobi, za poređenje sa renderom. */
  vjerno?: boolean
  /** Umjesto pogleda: odakle i kuda, i ugao snimanja. Mjere su u metrima. */
  kamera?: { iz: [number, number, number]; u: [number, number, number]; fov: number }
}
export type Scena = Awaited<ReturnType<typeof napraviScenu>>

export const ima3d = () => {
  try {
    const c = document.createElement('canvas').getContext('webgl2')
    c?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!c
  } catch {
    return false
  }
}

const slikaIz = (u: string, boja: boolean, ponovi: boolean, a: number) =>
  new THREE.TextureLoader().loadAsync(u).then((t) => {
    t.colorSpace = boja ? THREE.SRGBColorSpace : THREE.NoColorSpace
    if (ponovi) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping
    t.anisotropy = a
    return t
  })
const izPola = (v: number) => {
  const e = (v >> 10) & 31
  const m = v & 1023
  return (v & 0x8000 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024))
}
/** Svjetlo na frontovima odobrene kuhinje, za koje je ekspozicija 1. */
const IZLAZ_PREMA = 0.34
const BOJA_PREMA: Vektor = [1.32, 1, 0.761]
/** Sunce izdvojeno sa slike neba (izrada/proba-svjetla/mjereno/nebo-sunce.json). */
const SUNCE_NEBA: Nebo['sunce'] = {
  ka: [-0.5397757060649768, 0.24521154866762754, -0.8053033487711817],
  jacina: [5.0641721730588625, 5.061415350390778, 4.757808858926912],
}

export async function napraviScenu(platno: HTMLCanvasElement, prva: Kuhinja, o: Opcije = {}) {
  const slab = o.slab ?? (matchMedia('(pointer:coarse)').matches || innerWidth < 800)
  const mirno = o.mirno ?? matchMedia('(prefers-reduced-motion:reduce)').matches
  const put = o.putanja ?? '/3d/'
  const kadrova = slab ? 32 : 64

  const R = new THREE.WebGLRenderer({ canvas: platno, antialias: false, powerPreference: 'high-performance' })
  R.info.autoReset = false
  R.shadowMap.enabled = true
  R.shadowMap.type = THREE.PCFShadowMap
  R.toneMapping = THREE.NoToneMapping
  R.outputColorSpace = THREE.LinearSRGBColorSpace
  const scena = new THREE.Scene()
  const kam = new THREE.PerspectiveCamera(38, 1, 0.05, 60)

  const an = slab ? 4 : 8
  const [orah, kamen, pod, pogled, tabela, bajtovi] = await Promise.all([
    slikaIz(`${put}orah.webp`, true, true, an),
    slikaIz(`${put}kamen.webp`, true, true, an),
    slikaIz(`${put}pod.webp`, true, true, an),
    slikaIz(`${put}pogled.webp`, true, false, an),
    slikaIz(`${put}boje.png`, false, false, 1),
    fetch(`${put}nebo.bin`).then((r) => {
      if (!r.ok) throw new Error('Nema podataka o nebu')
      return r.arrayBuffer()
    }),
  ])
  pod.wrapS = pod.wrapT = THREE.RepeatWrapping
  pogled.wrapS = THREE.MirroredRepeatWrapping
  tabela.generateMipmaps = false
  tabela.minFilter = tabela.magFilter = THREE.LinearFilter
  const nebo: Nebo = { slika: Float32Array.from(new Uint16Array(bajtovi), izPola), sunce: SUNCE_NEBA }
  const T: Teksture = { orah, kamen, pod, pogled, tabela }
  const U = napraviVrijednosti()
  const M = napraviMaterijale(T, U)
  const { komp, prosjek, izlaganje } = napraviIzlaz(R, scena, kam, tabela, slab)

  const sunce = new THREE.DirectionalLight(0xffffff, 0)
  sunce.castShadow = true
  sunce.shadow.mapSize.setScalar(slab ? 2048 : 4096)
  Object.assign(sunce.shadow, { radius: 1.6, bias: -0.0004, normalBias: 0.004 })
  scena.add(sunce, sunce.target)
  const sunce0 = new THREE.Vector3()
  const osa1 = new THREE.Vector3(1, 0, 0)
  const osa2 = new THREE.Vector3(0, 0, 1)
  let jakoSunce = 0
  const bojaSunca = new THREE.Color(1, 1, 1)

  // ---------- svjetlo u pozadini ----------
  const radnik = new Worker(new URL('./radnik.ts', import.meta.url), { type: 'module' })
  let zahtjev = 0
  let radi = false
  type Posao = { br: number; z: ZahtjevMapa; gotovo: (m: Mape | null) => void }
  let sljedeci: Posao | null = null
  let tekuci: Posao | null = null
  const pusti = () => {
    if (radi || !sljedeci) return
    tekuci = sljedeci
    sljedeci = null
    radi = true
    radnik.postMessage({ br: tekuci.br, z: tekuci.z })
  }
  radnik.onmessage = (e: MessageEvent<{ br: number; m: Mape }>) => {
    radi = false
    tekuci?.gotovo(e.data.m)
    pusti()
  }
  const izracunaj = (z: ZahtjevMapa) =>
    new Promise<Mape | null>((gotovo) => {
      sljedeci?.gotovo(null)
      sljedeci = { br: ++zahtjev, z, gotovo }
      pusti()
    })

  // ---------- gradnja ----------
  let k = prva
  let O: Okvir[] = []
  let kuh = new THREE.Group()
  let soba: ReturnType<typeof napraviSobu> | null = null
  let kljucSobe = ''
  let kljucSvjetla = ''
  let pokretni: THREE.Group[] = []
  /** Izgrađeni nizovi po sadržaju: niz koji se nije promijenio ostaje kakav jeste, i otvorene ladice sa njim. */
  let gotovi = new Map<string, { n: THREE.Group; pokretni: THREE.Group[] }>()
  let prostor: Prostor = { w: 1, d: 1, kutije: [] }
  let P = pogledi(prva, okviri(prva), 1.6)
  let sada: Pogled = 'cijela'
  let danas = 0
  let mjera = 0
  let izlaz = 1
  let punoSunce = false
  let bojaSvjetla: Vektor = [1, 1, 1]
  const bijelo = new THREE.Vector3(1, 1, 1)
  let prosjekSvjetla = 0
  let prekini = 0

  const oslobodi = (g: THREE.Object3D) =>
    g.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return
      m.geometry.dispose()
      if (m.userData.posebno) (m.material as THREE.Material).dispose()
    })

  const okolina = new THREE.WebGLCubeRenderTarget(slab ? 128 : 256, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  })
  const kocka = new THREE.CubeCamera(0.05, 40, okolina)
  const pm = new THREE.PMREMGenerator(R)
  let odsjaj: THREE.WebGLRenderTarget | null = null
  /** Odsjaj na lakiranim i metalnim dijelovima je slika ove iste sobe, ujutru i bez kuhinje. */
  const snimiOkolinu = () => {
    const [noc, vidi] = [U.noc.value, kuh.visible]
    U.noc.value = 0
    kuh.visible = false
    pokaziZidove(true)
    kocka.position.set(prostor.w * 0.5, (k.prostor.visina / 100) * 0.52, prostor.d * 0.5)
    kocka.update(R, scena)
    const n = pm.fromCubemap(okolina.texture)
    odsjaj?.dispose()
    odsjaj = n
    M.okolina(n.texture)
    U.noc.value = noc
    kuh.visible = vidi
  }

  /** Zid između kamere i kuhinje se ne vidi, ni njegovi prozori ni vrata. */
  const pokaziZidove = (sve = false) => {
    if (!soba) return
    const [x, z] = [kam.position.x, kam.position.z]
    const iza: Record<ImeZida, boolean> = {
      kuhinja: z < 0,
      desni: x > prostor.w,
      naspram: z > prostor.d,
      lijevi: x < 0,
    }
    for (const i of Object.keys(iza) as ImeZida[]) {
      soba.zidovi[i].visible = sve || !iza[i]
      soba.produzeci[i].visible = !sve && iza[i]
    }
  }

  const pustiDan = (v: number) => {
    danas = v
    const d = uDanu(v)
    U.noc.value = d.noc
    U.ledI.value = k.izbor.led ? 1 : 0
    sunce.intensity = (jakoSunce * d.sunce) / (punoSunce ? 1 : Math.max(1, izlaz) ** 0.6)
    sunce.color.setRGB(bojaSunca.r * d.topliji[0], bojaSunca.g * d.topliji[1], bojaSunca.b * d.topliji[2])
    M.led.emissiveIntensity = k.izbor.led ? d.noc * 9 : 0
    M.vitrina.emissiveIntensity = k.izbor.led ? d.noc * 0.24 : 0
    M.vitrinaPosudje.emissiveIntensity = k.izbor.led ? d.noc * 0.13 : 0
    M.postaviPogled(d.noc)
    prekini = 0
  }

  /** Sa `prazna` se svjetlo računa kao da ormara nema, a ekspozicija ostaje ista. */
  async function postavi(nova: Kuhinja, prazna = false) {
    k = nova
    O = okviri(k)
    prostor = { w: k.prostor.sirina / 100, d: k.prostor.dubina / 100, kutije: kutije(k, O) }
    const z = BOJE_ZIDA[k.izbor.zid] ?? [1, 1, 1]
    const p = BOJE_PODA[k.izbor.pod] ?? [1, 1, 1]
    const s = sobaOd(k, {
      zid: ZID0.map((v, i) => v * (z[i] as number)) as unknown as Vektor,
      plafon: [0.8, 0.79, 0.77],
      pod: POD0.map((v, i) => v * (p[i] as number)) as unknown as Vektor,
    })
    M.oboji(k.izbor)
    const ks = JSON.stringify([k.prostor, k.otvori, s.otvori])
    if (ks !== kljucSobe) {
      kljucSobe = ks
      if (soba) {
        scena.remove(soba.g)
        oslobodi(soba.g)
      }
      soba = napraviSobu(k, s, M)
      scena.add(soba.g)
    }
    const g = new THREE.Group()
    pokretni = []
    const novi: typeof gotovi = new Map()
    for (const [i, okv] of O.entries()) {
      const kljuc = JSON.stringify([i, okv, k.izbor, k.uredjaji, k.prostor, k.otvori])
      const ima = gotovi.get(kljuc)
      if (ima) {
        novi.set(kljuc, ima)
        pokretni.push(...ima.pokretni)
        g.add(ima.n)
        continue
      }
      const n = new THREE.Group()
      n.matrixAutoUpdate = false
      n.matrix
        .makeBasis(new THREE.Vector3(...okv.x), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...okv.n))
        .setPosition(...okv.o)
      const b = gradnjaZa(k, okv, i, M, n)
      napraviNiz(b)
      spoji(n, i)
      pokretni.push(...b.pokretni)
      novi.set(kljuc, { n, pokretni: b.pokretni })
      g.add(n)
    }
    gotovi = novi
    scena.remove(kuh)
    oslobodi(kuh)
    kuh = g
    scena.add(g)
    postaviOkvire(U, O, s)

    const L = svjetloDana(k.izbor.ambijent, s, nebo)
    const j = Math.max(...L.sunce.jacina)
    jakoSunce = j * KROZ_STAKLO
    if (j) bojaSunca.setRGB(L.sunce.jacina[0] / j, L.sunce.jacina[1] / j, L.sunce.jacina[2] / j)
    const ka = new THREE.Vector3(...L.sunce.ka)
    const r = Math.hypot(prostor.w, prostor.d, s.h) / 2 + 0.4
    sunce.target.position.set(prostor.w / 2, s.h / 2, prostor.d / 2)
    sunce0.copy(sunce.target.position).addScaledVector(ka, r + 2)
    sunce.position.copy(sunce0)
    osa1.set(0, 1, 0).cross(ka).normalize()
    osa2.copy(ka).cross(osa1).normalize()
    Object.assign(sunce.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.2, far: 2 * r + 4 })
    sunce.shadow.camera.updateProjectionMatrix()
    izmjeri()
    pustiDan(danas)

    const zaSvjetlo = prazna ? [] : prostor.kutije
    const nova_ = JSON.stringify([s, k.izbor.ambijent, k.izbor.boja, zaSvjetlo])
    if (nova_ === kljucSvjetla) return
    kljucSvjetla = nova_
    const m = await izracunaj({
      soba: s,
      nebo: L.nebo,
      sunce: L.sunce,
      okviri: O.map(({ o, x, n, duzina, ostrvo }) => ({ o, x, n, duzina, ostrvo })),
      kutije: zaSvjetlo,
      boja: ALBEDO[k.izbor.boja] ?? ZID0,
    })
    if (!m) return
    mjera = m.ms
    postaviSlojeve(U, m)
    if (prazna) {
      prekini = 0
      return
    }
    prosjekSvjetla = m.prosjek
    bojaSvjetla = m.boja
    // tamnija soba se slika duže; pogled kroz prozor zato ne smije da izgori
    izlaz = Math.min(5, Math.max(0.85, (IZLAZ_PREMA / m.prosjek) ** 0.78))
    // mala soba nema šta da odbije svjetlo, pa se slika svjetlije; velika ostaje kao odobrena kuhinja od oraha
    const mala = Math.min(1, Math.max(0, (39 - prostor.w * prostor.d) / 19))
    izlaz *= 1 + mala * (1.62 * (0.233 / m.prosjek) ** 0.2 - 1)
    // foto-aparat dijelom poništi boju svjetla: bijeli zid u sjeni ne smije da bude plav
    const wb = (q: 0 | 2) => ((BOJA_PREMA[q] as number) / m.boja[q]) ** 0.55
    bijelo.set(wb(0), 1, wb(2))
    U.korito.value = Math.min(1.2, Math.max(0.1, m.prosjek / IZLAZ_PREMA))
    izlaganje.value.copy(bijelo).multiplyScalar(izlaz)
    M.pogledNapolje(L.pogled, izlaz)
    pustiDan(danas)
    snimiOkolinu()
    prekini = 0
  }

  // ---------- kamera ----------
  const kon = new OrbitControls(kam, platno)
  Object.assign(kon, {
    enableDamping: !mirno,
    dampingFactor: 0.07,
    enablePan: false,
    minDistance: 1.1,
    maxDistance: 7.5,
    minPolarAngle: 0.95,
    maxPolarAngle: 1.6,
    rotateSpeed: 0.45,
  })
  let let_: {
    t: number
    d: number
    f0: number
    f: number
    p0: THREE.Vector3
    c0: THREE.Vector3
    p: THREE.Vector3
    c: THREE.Vector3
  } | null = null
  let rub: Rub = BEZ_RUBA
  /** Element koji se uređuje na telefonu; dok je izabran, „cijela“ znači kadar oko njega. */
  let uz: { niz: number; el: number; gore: boolean } | null = null
  const kadar = (n: Pogled): Mjesto => {
    const okv = uz && n === 'cijela' ? O[uz.niz] : undefined
    const a = (platno.clientWidth || 16) / (platno.clientHeight || 9)
    return (okv && uz && uzElement(P.cijela, okv, uz.el, uz.gore, a, rub, vrhKuhinje(k.prostor.visina))) || P[n]
  }
  const ogranici = () => {
    const s = sada === 'cijela' ? P.siri : 1.3
    const m = kadar(sada)
    const ugao = uz ? Math.atan2(m.p.x - m.c.x, m.p.z - m.c.z) : P.ugao
    kon.minAzimuthAngle = ugao - s
    kon.maxAzimuthAngle = ugao + s
  }
  const idi = (n: Pogled, trajanje = 1.5) => {
    if (hod) setnja(false)
    sada = n
    const m = kadar(n)
    kon.minAzimuthAngle = Number.NEGATIVE_INFINITY
    kon.maxAzimuthAngle = Number.POSITIVE_INFINITY
    let_ = {
      t: mirno ? 1 : 0,
      d: trajanje,
      f0: kam.fov,
      f: m.fov,
      p0: kam.position.clone(),
      c0: kon.target.clone(),
      p: m.p,
      c: m.c,
    }
    prekini = 0
  }
  const izmjeri = () => {
    const w = platno.clientWidth || 16
    const h = platno.clientHeight || 9
    rub = o.rub?.() ?? BEZ_RUBA
    P = pogledi(k, O, w / h, rub, punaLadica())
  }
  const velicina = () => {
    const w = platno.clientWidth || 16
    const h = platno.clientHeight || 9
    const d = Math.min(devicePixelRatio, slab ? 1.5 : 1.75)
    R.setPixelRatio(d)
    R.setSize(w, h, false)
    komp.setPixelRatio(d)
    komp.setSize(w, h)
    kam.aspect = w / h
    izmjeri()
    if (!hod && !let_) kam.fov = kadar(sada).fov
    kam.setViewOffset(w, h, rub.x, rub.y, w, h)
    prekini = 0
  }
  const stani = (n: Pogled) => {
    sada = n
    kam.position.copy(P[n].p)
    kon.target.copy(P[n].c)
    kam.fov = P[n].fov
    kam.updateProjectionMatrix()
    ogranici()
  }

  // ---------- šetnja ----------
  let hod: Hod | null = null
  const tipke = new Set<Smjer>()
  const setnja = (da: boolean): boolean => {
    if (da && !hod) {
      const [px, pz] = [P.cijela.p.x, P.cijela.p.z]
      const m = pocetak(prostor, Math.min(prostor.w, Math.max(0, px)), Math.min(prostor.d, Math.max(0, pz)))
      if (!m) return false
      let_ = null
      kon.enabled = false
      const [dx, dz] = [P.cijela.c.x - m[0], P.cijela.c.z - m[1]]
      hod = { x: m[0], z: m[1], u: Math.atan2(dx, -dz), v: -0.1, ka: null }
      kam.fov = kam.aspect < 1 ? 70 : 56
      kam.updateProjectionMatrix()
    } else if (!da && hod) {
      hod = null
      tipke.clear()
      kon.enabled = true
      idi('cijela')
    }
    prekini = 0
    o.setnja?.(!!hod)
    return !!hod
  }
  const gledaj = () => {
    if (!hod) return
    const [cu, cv] = [Math.cos(hod.u), Math.cos(hod.v)]
    kam.position.set(hod.x, OCI, hod.z)
    kon.target.set(hod.x + Math.sin(hod.u) * cv * 1.4, OCI + Math.sin(hod.v) * 1.4, hod.z - cu * cv * 1.4)
    kam.lookAt(kon.target)
  }

  // ---------- ostrvo ispred izabranog elementa ----------
  let istaknut: { niz: number; el: number } | null = null
  let skriven = -1
  /** Redni broj ostrva kad stoji između kamere i donjeg elementa koji se uređuje, inače -1. */
  const zaklanja = () => {
    const okv = istaknut ? O[istaknut.niz] : undefined
    const e = okv?.donji.find((q) => q.i === istaknut?.el)
    const j = O.findIndex((q) => q.ostrvo)
    const ostrvo = O[j]
    if (hod || !okv || !e || !ostrvo || okv === ostrvo) return -1
    const kutija = new THREE.Box3().setFromPoints([
      new THREE.Vector3(...uSobu(ostrvo, 0, 0, -OSTRVO_IZA)),
      new THREE.Vector3(...uSobu(ostrvo, ostrvo.duzina, PLOCA_V, DUB)),
    ])
    const pogodak = new THREE.Vector3()
    const pogled = new THREE.Ray(kam.position)
    for (const x of [0.1, 0.5, 0.9])
      for (const y of [0.2, 0.5, 0.8]) {
        const cilj = new THREE.Vector3(...uSobu(okv, e.a + (e.b - e.a) * x, y, DUB + 0.02))
        pogled.lookAt(cilj)
        if (pogled.intersectBox(kutija, pogodak) && pogodak.distanceTo(kam.position) < cilj.distanceTo(kam.position))
          return j
      }
    return -1
  }
  const sakrijOstrvo = (koje: number) => {
    skriven = koje
    kuh.children.forEach((n, i) => {
      n.visible = i !== koje
    })
  }

  // ---------- dodir ----------
  const zrak = new THREE.Raycaster()
  const pogodi = (x: number, y: number) => {
    const r = platno.getBoundingClientRect()
    zrak.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), kam)
    const vidi = (m: THREE.Object3D | null): boolean => !m || (m.visible && vidi(m.parent))
    const h = zrak.intersectObject(kuh, true).find((q) => vidi(q.object))
    if (!h) return null
    let g: THREE.Object3D | null = h.object
    while (g && !stanjeOd(g).vrsta) g = g.parent
    return { h, g: g as THREE.Group | null }
  }
  const opisi = (h: THREE.Intersection, g: THREE.Object3D | null): Dodir => {
    const mreza = h.object as THREE.Mesh
    const a = mreza.geometry.getAttribute('niz')
    const niz = a && h.face ? Math.round(a.getX(h.face.a)) : 0
    const mat = mreza.material
    const dio =
      mat === M.radna(k.izbor.ploca) && h.point.y < 0.93
        ? 'ploca'
        : mat === M.obloga(k.izbor.obloga)
          ? 'obloga'
          : mat === M.front(k.izbor.boja) || mat === M.front(k.izbor.bojaGore)
            ? 'front'
            : null
    if (g) {
      const u = stanjeOd(g)
      return { niz: u.niz, el: u.el < 0 ? null : u.el, gore: u.gore, dio: dio ?? 'front' }
    }
    const okv = O[niz]
    const u = okv ? (h.point.x - okv.o[0]) * okv.x[0] + (h.point.z - okv.o[2]) * okv.x[2] : 0
    const ispod = okv?.donji.find((q) => u >= q.a && u < q.b)
    // visoki element je jedan komad do vrha, iznad njega nema visećeg
    const gore = h.point.y > 1.44 && !(ispod && jeVisok(ispod.vrsta))
    const e =
      dio === 'ploca' || dio === 'obloga' ? undefined : gore ? okv?.gornji.find((q) => u >= q.a && u < q.b) : ispod
    return { niz, el: e?.i ?? null, gore, dio }
  }
  let dolje: [number, number] | null = null
  let vuce: [number, number] | null = null
  const ravanPoda = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const slusaj = new AbortController()
  const S = { signal: slusaj.signal }
  platno.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) return
      dolje = [e.clientX, e.clientY]
      let_ = null
      if (hod) vuce = [e.clientX, e.clientY]
      else ogranici()
    },
    S,
  )
  platno.addEventListener(
    'pointermove',
    (e) => {
      if (hod && vuce && e.isPrimary) {
        hod.u -= (e.clientX - vuce[0]) * 0.0042
        hod.v = Math.min(0.5, Math.max(-0.7, hod.v + (e.clientY - vuce[1]) * 0.003))
        vuce = [e.clientX, e.clientY]
        prekini = 0
      } else if (!slab && !e.buttons) platno.style.cursor = pogodi(e.clientX, e.clientY)?.g ? 'pointer' : 'grab'
    },
    S,
  )
  platno.addEventListener(
    'pointerup',
    (e) => {
      vuce = null
      const d = dolje
      dolje = null
      if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 7) return
      const p = pogodi(e.clientX, e.clientY)
      if (p) {
        if (p.g) {
          otvori(p.g)
          prekini = 0
        }
        o.dodir?.(opisi(p.h, p.g))
        return
      }
      const m = new THREE.Vector3()
      if (hod && zrak.ray.intersectPlane(ravanPoda, m) && slobodno(prostor, m.x, m.z)) hod.ka = [m.x, m.z]
      o.dodir?.(null)
    },
    S,
  )
  addEventListener(
    'pointerup',
    () => {
      vuce = null
    },
    S,
  )
  addEventListener(
    'keydown',
    (e) => {
      if (!hod || (e.target instanceof Element && e.target.matches('input,select,textarea'))) return
      const t = TIPKE[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      if (t) {
        tipke.add(t)
        e.preventDefault()
      }
      if (e.key === 'Escape') setnja(false)
    },
    S,
  )
  addEventListener(
    'keyup',
    (e) => {
      const t = TIPKE[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      if (t) tipke.delete(t)
    },
    S,
  )
  addEventListener('blur', () => tipke.clear(), S)
  kon.addEventListener('change', () => {
    prekini = 0
  })
  let prekinuto = false
  platno.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      prekinuto = true
      o.prekid?.()
    },
    S,
  )

  // ---------- crtanje ----------
  const projekcija: Projekcija = (i, u, y, v) => {
    const okv = O[i]
    if (!okv) return [0, 0, 2]
    const q = new THREE.Vector3(...uSobu(okv, u, y, v)).project(kam)
    return [(q.x * 0.5 + 0.5) * platno.clientWidth, (-q.y * 0.5 + 0.5) * platno.clientHeight, q.z]
  }
  const crtaj = (i: number, w: number, h: number, dt: number) => {
    prosjek.n = i
    R.info.reset()
    kam.setViewOffset(
      w,
      h,
      rub.x + (i ? (halton(i, 2) - 0.5) * 1.1 : 0),
      rub.y + (i ? (halton(i, 3) - 0.5) * 1.1 : 0),
      w,
      h,
    )
    const a = halton(i, 5) * 6.2832
    const d = i ? Math.sqrt(halton(i, 7)) * 0.058 : 0
    sunce.position
      .copy(sunce0)
      .addScaledVector(osa1, Math.cos(a) * d)
      .addScaledVector(osa2, Math.sin(a) * d)
    pokaziZidove()
    komp.render(dt)
  }
  const sat = new THREE.Timer()
  let id = 0
  const brzina = { kadar: 0, zbir: 0, n: 0, fps: 0 }
  const petlja = () => {
    id = requestAnimationFrame(petlja)
    sat.update()
    const dt = Math.min(0.05, sat.getDelta())
    if (prekinuto) return
    let zivo = pomjeri(pokretni, dt, mirno)
    if (let_) {
      let_.t = Math.min(1, let_.t + dt / let_.d)
      const e = 1 - (1 - let_.t) ** 4
      kam.position.lerpVectors(let_.p0, let_.p, e)
      kon.target.lerpVectors(let_.c0, let_.c, e)
      kam.fov = let_.f0 + (let_.f - let_.f0) * e
      kam.updateProjectionMatrix()
      if (let_.t >= 1) {
        let_ = null
        ogranici()
      }
      zivo = true
    }
    if (hod) {
      if (korak(hod, prostor, tipke, dt)) zivo = true
      gledaj()
    } else kon.update()
    if (zivo) prekini = 0
    if (prekini >= kadrova) return
    const i = prekini++
    if (!i) sakrijOstrvo(zaklanja())
    crtaj(i, platno.clientWidth, platno.clientHeight, dt)
    if (!i) o.prati?.(projekcija)
    brzina.kadar++
    brzina.zbir += dt
    if (++brzina.n === 60) {
      brzina.fps = Math.round(60 / brzina.zbir)
      brzina.n = brzina.zbir = 0
    }
  }

  /** Mirna slika trenutne kuhinje, za ponudu, dijeljenje i strane bez 3D-a. */
  function slikaj({
    noc = danas,
    pogled = 'cijela',
    w = 1280,
    h = 720,
    n = 20,
    tip = 'image/jpeg',
    kvalitet = 0.88,
    prazno = false,
    otvoreno = false,
    vjerno = false,
    kamera,
  }: Slika = {}) {
    const staro = { d: danas, p: kam.position.clone(), c: kon.target.clone(), f: kam.fov, r: rub }
    const stanja = pokretni.map((g) => stanjeOd(g).t)
    punoSunce = vjerno
    sakrijOstrvo(-1)
    pustiDan(noc)
    kuh.visible = !prazno
    const lad = pogled === 'ladica' ? punaLadica()?.g : undefined
    for (const g of pokretni) postaviNa(g, otvoreno || g === lad ? 1 : 0)
    if (!o.samoSlike || platno.width !== w || platno.height !== h) {
      R.setPixelRatio(1)
      R.setSize(w, h, false)
      komp.setPixelRatio(1)
      komp.setSize(w, h)
    }
    rub = BEZ_RUBA
    kam.aspect = w / h
    const m = pogledi(k, O, w / h, BEZ_RUBA, punaLadica())[pogled]
    if (kamera) {
      kam.position.set(...kamera.iz)
      kam.fov = kamera.fov
      kam.lookAt(...kamera.u)
      kam.updateProjectionMatrix()
    } else {
      kam.position.copy(m.p)
      kam.fov = m.fov
      kam.lookAt(m.c)
    }
    kam.updateMatrixWorld()
    for (let i = 0; i < n; i++) crtaj(i, w, h, 0.016)
    const u = platno.toDataURL(tip, kvalitet)
    kuh.visible = true
    pokretni.forEach((g, i) => {
      postaviNa(g, stanja[i] ?? 0)
    })
    rub = staro.r
    if (!o.samoSlike) velicina()
    kam.position.copy(staro.p)
    kon.target.copy(staro.c)
    kam.fov = staro.f
    kam.lookAt(staro.c)
    kam.updateProjectionMatrix()
    punoSunce = false
    pustiDan(staro.d)
    return u
  }
  function sirinaOd(g: THREE.Object3D) {
    const u = stanjeOd(g)
    const e = O[u.niz]?.donji.find((q) => q.i === u.el)
    return e ? e.b - e.a : 0
  }

  /** Najšira ladica sa posuđem, gornja od dvije. */
  function punaLadica() {
    const g = pokretni
      .filter((g) => stanjeOd(g).sadrzaj)
      .reduce<THREE.Group | undefined>((n, g) => (n && sirinaOd(n) > sirinaOd(g) ? n : g), undefined)
    return g && { g, niz: stanjeOd(g).niz, el: stanjeOd(g).el }
  }

  await postavi(prva)
  velicina()
  stani('cijela')
  const gleda = new ResizeObserver(() => {
    velicina()
    // promjena veličine briše sliku; nova se crta odmah, da ne bljesne prazno
    if (!prekinuto) crtaj(0, platno.clientWidth || 16, platno.clientHeight || 9, 0)
    o.prati?.(projekcija)
  })
  if (!o.samoSlike) {
    gleda.observe(platno)
    petlja()
  }

  return {
    postavi,
    idi,
    /** Približi element niza koji se uređuje, ili se vrati na cijelu kuhinju. */
    uz(g: { niz: number; el: number; gore: boolean } | null) {
      if (hod || (!g && !uz) || (g && uz && g.niz === uz.niz && g.el === uz.el && g.gore === uz.gore && !let_)) return
      uz = g
      izmjeri()
      idi('cijela', 0.6)
    },
    /** Donji element koji se uređuje: ostrvo ispred njega se tada ne crta. */
    istakni(g: { niz: number; el: number } | null) {
      if (g?.niz === istaknut?.niz && g?.el === istaknut?.el) return
      istaknut = g
      prekini = 0
    },
    /** Redni broj niza koji se trenutno ne crta, ili -1. */
    skriven: () => skriven,
    setnja,
    dan: pustiDan,
    slikaj,
    projekcija,
    /** Samo oznake preko slike; kuhinja se ne gradi iznova. */
    osvjezi: () => o.prati?.(projekcija),
    /** Dugmad za hodanje na telefonu. */
    hodaj(s: Smjer, da: boolean) {
      if (da) tipke.add(s)
      else tipke.delete(s)
    },
    /** Gdje stoji i kuda gleda kamera, za tlocrt. */
    oko: () => ({ x: kam.position.x, z: kam.position.z, cx: kon.target.x, cz: kon.target.z }),
    /** Otvori ili zatvori element; bez cilja mijenja stanje. */
    otvori(niz: number, el: number, gore = false, da?: boolean) {
      for (const g of pokretni) {
        const u = stanjeOd(g)
        if (u.niz === niz && u.el === el && u.gore === gore) otvori(g, da)
      }
      prekini = 0
    },
    otvoriSve(da: boolean) {
      for (const g of pokretni) otvori(g, da)
      prekini = 0
    },
    otvoriLadicu(da = true) {
      const l = punaLadica()
      if (l) otvori(l.g, da)
      prekini = 0
    },
    imaLadicu: () => !!punaLadica(),
    /** Za provjeru boja prema renderu (testovi/boje). */
    unutra: () => ({
      kuh,
      soba: sobaOd(k, { zid: ZID0, plafon: [0.8, 0.79, 0.77], pod: POD0 }),
      sunce: sunce0.clone().sub(sunce.target.position).normalize().toArray(),
      izlaganje: izlaganje.value.toArray(),
      kamera: (n: Pogled, a: number) => {
        const m = pogledi(k, O, a, BEZ_RUBA, punaLadica())[n]
        return { p: m.p.toArray(), c: m.c.toArray(), fov: m.fov }
      },
    }),
    vrh: () => vrhKuhinje(k.prostor.visina),
    mjerenje: () => ({
      fps: brzina.fps,
      svjetlo: Math.round(mjera),
      prosjek: +prosjekSvjetla.toFixed(3),
      izlaganje: +izlaz.toFixed(2),
      boja: bojaSvjetla.map((v) => +v.toFixed(3)),
      poziva: R.info.render.calls,
      trouglova: R.info.render.triangles,
    }),
    kraj() {
      cancelAnimationFrame(id)
      gleda.disconnect()
      slusaj.abort()
      radnik.terminate()
      kon.dispose()
      oslobodi(scena)
      odsjaj?.dispose()
      okolina.dispose()
      pm.dispose()
      komp.dispose()
      R.dispose()
    },
  }
}
