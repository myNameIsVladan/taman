// Materijali kuhinje i sobe. Boje su izmjerene prema renderima iz prototipa; svjetlo dolazi iz slojeva (mape.ts).
import * as THREE from 'three'
import type { Izbor } from '../kuhinja/model.ts'
import { MN, MS, RAV, RAVNI } from './mape.ts'
import { DUB_G, LIN, type Okvir, PLOCA_V } from './prostor.ts'

export type Teksture = Record<'orah' | 'kamen' | 'pod' | 'pogled' | 'tabela', THREE.Texture>
export const NAJVISE_NIZOVA = 5
const NAJVISE_LED = 8

const slojevi = (w: number, h: number, n: number) => {
  const t = new THREE.DataArrayTexture(new Uint16Array(w * h * n * 4).fill(14336), w, h, n)
  t.format = THREE.RGBAFormat
  t.type = THREE.HalfFloatType
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}
const nule = (n: number) => Array.from({ length: n }, () => new THREE.Vector3())

/** Zajedničke vrijednosti; mijenjaju se jednom, a vide ih svi materijali. */
export const napraviVrijednosti = () => ({
  mapN: { value: slojevi(MN.w, MN.h, NAJVISE_NIZOVA * RAVNI.length) },
  mapS: { value: slojevi(MS.w, MS.h, 6) },
  nizO: { value: nule(NAJVISE_NIZOVA) },
  nizX: { value: nule(NAJVISE_NIZOVA) },
  nizN: { value: nule(NAJVISE_NIZOVA) },
  nizL: { value: new Float32Array(NAJVISE_NIZOVA).fill(1) },
  led: { value: Array.from({ length: NAJVISE_LED }, () => new THREE.Vector3()) },
  ledBr: { value: 0 },
  ledI: { value: 1 },
  noc: { value: 0 },
  /** Koliko je svjetla u ovoj sobi prema odobrenoj; za korito sudopere. */
  korito: { value: 1 },
  sobaV: { value: new THREE.Vector3(1, 1, 1) },
})
export type Vrijednosti = ReturnType<typeof napraviVrijednosti>

export function postaviSlojeve(U: Vrijednosti, m: { nizovi: Uint16Array; soba: Uint16Array }) {
  const p = U.mapN.value.image.data as Uint16Array
  p.set(m.nizovi)
  U.mapN.value.needsUpdate = true
  ;(U.mapS.value.image.data as Uint16Array).set(m.soba)
  U.mapS.value.needsUpdate = true
}
export function postaviOkvire(U: Vrijednosti, O: Okvir[], soba: { w: number; h: number; d: number }) {
  U.sobaV.value.set(soba.w, soba.h, soba.d)
  let br = 0
  for (const [i, o] of O.entries()) {
    U.nizO.value[i]?.set(...o.o)
    U.nizX.value[i]?.set(...o.x)
    U.nizN.value[i]?.set(...o.n)
    U.nizL.value[i] = o.duzina
    let od: number | null = null
    const g = o.gornji
    for (const [j, e] of g.entries()) {
      const ima = e.vrsta !== 'praznina'
      if (ima && od === null) od = e.a
      if (od !== null && (!ima || j === g.length - 1)) {
        if (br < NAJVISE_LED) U.led.value[br++]?.set(i, od, ima ? e.b : e.a)
        od = null
      }
    }
  }
  U.ledBr.value = br
}

const ZAJEDNICKO = /* glsl */ `
#ifndef MEKO
#define MEKO .35
#endif
varying vec3 vW; varying vec3 vWN; varying float vNiz;
uniform highp sampler2DArray mapN; uniform vec3 nizO[${NAJVISE_NIZOVA}], nizX[${NAJVISE_NIZOVA}], nizN[${NAJVISE_NIZOVA}]; uniform float nizL[${NAJVISE_NIZOVA}];
uniform vec3 led[${NAJVISE_LED}]; uniform int ledBr; uniform float ledI, noc; uniform vec3 sobaV;
vec3 danj(){ return mix(vec3(1.), vec3(.44,.36,.30), noc); }
vec3 sl(int n, int r, float u, float v){ return texture(mapN, vec3(clamp(u,.5/${MN.w}.,1.-.5/${MN.w}.), clamp(v,.5/${MN.h}.,1.-.5/${MN.h}.), float(n*${RAVNI.length}+r))).rgb; }
// svjetlo na ovom mjestu; pravac se dijeli na šest strana niza, pa okrugli predmeti nemaju ivicu
vec3 svjetlo(int i, vec3 p, vec3 n){
  vec3 q=p-nizO[i]; float u=dot(q,nizX[i])/nizL[i], v=dot(q,nizN[i]), y=p.y/${RAV.visina.toFixed(2)}, d=(v-(${RAV.v0.toFixed(3)}))/${(RAV.v1 - RAV.v0).toFixed(3)};
  vec3 m=vec3(dot(n,nizX[i]),n.y,dot(n,nizN[i])), w=m*m, e=vec3(0.);
  if(w.z>.002){ if(m.z>0.){ vec3 f=sl(i,0,u,y); if(v<.58){ vec3 z=sl(i,2,u,(p.y-${RAV.zid0.toFixed(2)})/${(RAV.zid1 - RAV.zid0).toFixed(2)}), g=sl(i,1,u,y); f=v<-.02?f:mix(z,mix(g,f,smoothstep(.40,.58,v)),smoothstep(.05,.34,v)); } e+=w.z*f; }
    else e+=w.z*(v<.0?sl(i,6,u,y):sl(i,2,u,.5)*.45); }
  // bok na slobodnom kraju ima svoj sloj; bok usred niza vidi sobu koso, pa dobija dio svjetla sa prednje strane
  if(w.x>.002){ float s=dot(q,nizX[i]); bool kraj=m.x<0.?s<.04:s>nizL[i]-.04; e+=w.x*(kraj?(m.x<0.?sl(i,4,d,y):sl(i,5,d,y)):mix(sl(i,2,u,(p.y-${RAV.zid0.toFixed(2)})/${(RAV.zid1 - RAV.zid0).toFixed(2)}),sl(i,0,u,y),smoothstep(.0,.6,v))*.6); }
  if(w.y>.002) e+=w.y*(m.y>0.?sl(i,3,u,d):sl(i,3,u,d)*.32);
  return e; }
// LED traka ispod visećih: duga tanka svjetiljka, izračunata tačno po dužini
vec3 ledSvj(vec3 p, vec3 n){ vec3 r=vec3(0.); if(noc<.01||ledI<.01||p.y>${(LIN - 0.01).toFixed(2)}) return r;
  for(int k=0;k<ledBr;k++){ int i=int(led[k].x); vec3 q=p-nizO[i]; float u=dot(q,nizX[i]), v=dot(q,nizN[i]); if(v<-.01) continue;
    // dalje od niza (pod, naspramni frontovi) svjetlo se gubi postepeno, bez ivice u visini trake
    vec2 l=vec2(${(LIN - 0.004).toFixed(3)}-p.y,${(DUB_G - 0.032).toFixed(3)}-v); float R=max(length(l),.03); vec2 d=l/R; float mk=MEKO*(1.-smoothstep(.45,.9,v)), c=max(dot(vec2(n.y,dot(n,nizN[i])),d),0.)*(mk+(1.-mk)*max(d.x,0.));
    float a=u-led[k].y, b=led[k].z-u, s=.5*(a/sqrt(R*R+a*a)+b/sqrt(R*R+b*b));
    if(p.y<.9){ float t=.343+.526/(1.446-p.y)*(v-.343); c*=mix(1.,smoothstep(.56,.74,t),mix(step(0.,min(a,b)),smoothstep(-.5,.1,min(a,b)),smoothstep(0.,.6,v))); }
    r+=vec3(1.,.66,.36)*max(s,0.)*c/R*noc*ledI*1.25; } return r; }
vec3 kutija(vec3 p, vec3 r){ vec3 a=-p/r, b=(sobaV-p)/r, m=max(a,b); float t=min(min(m.x,m.y),m.z); return normalize(p+r*max(t,.01)-sobaV*vec3(.5,.52,.5)); }
`
const VRH = (s: string) =>
  s
    .replace(
      '#include <common>',
      '#include <common>\nattribute float niz; varying float vNiz; varying vec3 vW; varying vec3 vWN;',
    )
    .replace(
      '#include <fog_vertex>',
      '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal); vNiz=niz;',
    )

function saSvjetlom<M extends THREE.Material>(m: M, U: Vrijednosti): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U)
    s.vertexShader = VRH(s.vertexShader)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${ZAJEDNICKO}`)
      .replace(
        '#include <envmap_physical_pars_fragment>',
        (THREE.ShaderChunk.envmap_physical_pars_fragment as string).replace(
          'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );',
          'reflectVec = kutija( vW, transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ) );',
        ),
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        { int in_=int(vNiz+.5); vec3 nW=normalize(vWN), e=svjetlo(in_,vW,nW); iblIrradiance=e*danj()+ledSvj(vW,nW);
          float zk=clamp(dot(e,vec3(.33))/max(dot(svjetlo(in_,vW+nizN[in_]*(.62-dot(vW-nizO[in_],nizN[in_])),nizN[in_]),vec3(.33)),.05),.3,1.); radiance*=mix(1.,zk,.6)*danj(); }`,
      )
  }
  m.customProgramCacheKey = () => 'kuhinja'
  return m
}

/** Zidovi, plafon i pod: sloj sobe daje svjetlo, a 3D sunce dodaje oštru sjenku. */
function saSobom<M extends THREE.Material>(m: M, U: Vrijednosti): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U)
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 sloj; varying vec3 vS; varying vec3 vW; varying vec3 vWN;',
      )
      .replace(
        '#include <fog_vertex>',
        '#include <fog_vertex>\nvS=sloj; vW=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);',
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n#define MEKO 0.\n${ZAJEDNICKO.replace('varying float vNiz;', 'const float vNiz=0.;')}\nvarying vec3 vS; uniform highp sampler2DArray mapS;`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        { vec2 g=clamp(vS.xy,vec2(.5/${MS.w}.,.5/${MS.h}.),1.-vec2(.5/${MS.w}.,.5/${MS.h}.)); iblIrradiance=texture(mapS,vec3(g,floor(vS.z+.05))).rgb*mix(vec3(1.),vec3(.40,.325,.27),noc)+ledSvj(vW,normalize(vWN)); radiance*=danj();
          // produžetak sobe iza kamere: istog svjetla kao zid uz njega, bez direktnog sunca
          if(fract(vS.z+.05)>.1){ reflectedLight.directDiffuse=vec3(0.); reflectedLight.directSpecular=vec3(0.); } }`,
      )
  }
  m.customProgramCacheKey = () => 'soba'
  return m
}

const rgb = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b)
/** Koliko je pogled kroz prozor svjetliji od sobe. */
const NAPOLJU = 1.9
export const BOJE_ZIDA: Record<string, [number, number, number]> = {
  'zid-bijela': [1, 1, 1],
  'zid-pijesak': [0.93, 0.82, 0.67],
  'zid-siva': [0.7, 0.73, 0.75],
  'zid-zelena': [0.7, 0.77, 0.66],
}
export const BOJE_PODA: Record<string, [number, number, number]> = {
  'pod-hrast': [1, 1, 1],
  'pod-tamni': [0.27, 0.21, 0.165],
  'pod-sivi': [0.8, 0.88, 0.98],
}
/** Koliko koji front vraća svjetla, za račun odbijanja. */
export const ALBEDO: Record<string, [number, number, number]> = {
  orah: [0.13, 0.062, 0.03],
  hrast: [0.4, 0.275, 0.16],
  plava: [0.13, 0.168, 0.212],
  antracit: [0.025, 0.028, 0.031],
  maslina: [0.127, 0.144, 0.084],
  kreda: [0.716, 0.686, 0.624],
}
export const ZID0: [number, number, number] = [0.735, 0.715, 0.68]
export const POD0: [number, number, number] = [0.357, 0.258, 0.197]

export type Materijali = ReturnType<typeof napraviMaterijale>
export function napraviMaterijale(T: Teksture, U: Vrijednosti) {
  const f = (o: THREE.MeshPhysicalMaterialParameters) => saSvjetlom(new THREE.MeshPhysicalMaterial(o), U)
  const metal = (r: number, g: number, b: number, hrap: number, m = 1) =>
    f({ color: rgb(r, g, b), roughness: hrap, metalness: m })
  /** Mat lak: širok i slab odsjaj, da tamna boja ostane tamna i na suncu. */
  const lak = (boja: number) => f({ color: new THREE.Color(boja), roughness: 0.6, specularIntensity: 0.55 })
  const plocice = (() => {
    const c = document.createElement('canvas')
    c.width = 384
    c.height = 256
    const x = c.getContext('2d') as CanvasRenderingContext2D
    x.fillStyle = '#c9c5bc'
    x.fillRect(0, 0, 384, 256)
    for (let i = 0; i < 12; i++) {
      const v = 236 + ((i * 7) % 5) * 3
      x.fillStyle = `rgb(${v},${v - 2},${v - 8})`
      x.fillRect(i * 32 + 1.5, 1.5, 29, 253)
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    return t
  })()
  /** Oznaka iz ponude → materijal; drvo ima godove, ostalo je lak. */
  const boja: Record<string, THREE.Material> = {
    orah: f({ map: T.orah, bumpMap: T.orah, bumpScale: 0.35, roughness: 0.43, specularIntensity: 0.9 }),
    hrast: f({ map: T.orah, bumpMap: T.orah, bumpScale: 0.3, roughness: 0.5, color: rgb(3.08, 4.44, 5.3) }),
    plava: lak(0x65727f),
    antracit: lak(0x2c2f31),
    maslina: lak(0x646a52),
    kreda: lak(0xdcd8cf),
  }
  const ploca: Record<string, THREE.Material> = {
    kamen: f({ map: T.kamen, roughness: 0.3 }),
    tamni: f({ map: T.kamen, color: rgb(0.115, 0.118, 0.125), roughness: 0.34 }),
    travertin: f({ map: T.kamen, color: rgb(0.86, 0.72, 0.55), roughness: 0.46 }),
    dekor: f({ map: T.pod, color: rgb(1.25, 1.08, 0.86), roughness: 0.5 }),
  }
  // svjetlo iza stakla: traka ispod svake police, najjače uz nju
  const pad = (() => {
    const p = new Uint8Array(32 * 4)
    for (let i = 0; i < 32; i++) p.fill(Math.round(255 * (0.16 + 0.84 * (i / 31) ** 2.2)), i * 4, i * 4 + 4)
    const t = new THREE.DataTexture(p, 1, 32)
    t.magFilter = t.minFilter = THREE.LinearFilter
    t.needsUpdate = true
    return t
  })()
  const toplo = rgb(1, 0.72, 0.44)
  const m = {
    boja,
    ploca,
    plocice: f({ map: plocice, bumpMap: plocice, bumpScale: 0.6, roughness: 0.16 }),
    bronza: metal(0.045, 0.036, 0.029, 0.38, 0.85),
    tamno: f({ color: rgb(0.02, 0.018, 0.017), roughness: 0.7 }),
    crno: f({ color: rgb(0.006, 0.006, 0.007), roughness: 0.06, specularIntensity: 0.45 }),
    crnoMat: f({ color: rgb(0.012, 0.012, 0.013), roughness: 0.42, metalness: 0.2 }),
    topao: metal(0.33, 0.235, 0.15, 0.26),
    celik: metal(0.42, 0.4, 0.37, 0.3),
    unutra: f({ color: rgb(0.3, 0.285, 0.26), roughness: 0.7 }),
    vitrina: f({
      color: rgb(0.3, 0.285, 0.26),
      roughness: 0.7,
      emissive: toplo,
      emissiveMap: pad,
      emissiveIntensity: 0,
    }),
    vitrinaPosudje: f({ color: rgb(0.77, 0.74, 0.68), roughness: 0.32, emissive: toplo, emissiveIntensity: 0 }),
    drvo: f({ color: rgb(0.4, 0.27, 0.16), roughness: 0.6 }),
    keramika: f({ color: rgb(0.77, 0.74, 0.68), roughness: 0.32 }),
    keramika2: f({ color: rgb(0.115, 0.095, 0.078), roughness: 0.55 }),
    boca: f({ color: rgb(0.2, 0.15, 0.02), roughness: 0.08 }),
    dimljeno: f({ color: rgb(0.03, 0.026, 0.022), roughness: 0.05, transparent: true, opacity: 0.42 }),
    list: f({ color: rgb(0.055, 0.085, 0.032), roughness: 0.5, side: THREE.DoubleSide }),
    limun: f({ color: rgb(0.8, 0.56, 0.075), roughness: 0.42 }),
    /** Zidana maska iznad visećih: ista boja kao zid. */
    maska: f({ color: rgb(...ZID0), roughness: 0.95 }),
    led: new THREE.MeshPhysicalMaterial({
      color: 0x000000,
      emissive: rgb(1, 0.72, 0.44),
      emissiveIntensity: 0,
      roughness: 1,
    }),
    zid: saSobom(new THREE.MeshPhysicalMaterial({ color: rgb(...ZID0), roughness: 0.95, specularIntensity: 0.4 }), U),
    plafon: saSobom(
      new THREE.MeshPhysicalMaterial({ color: rgb(0.8, 0.79, 0.77), roughness: 1, specularIntensity: 0.2 }),
      U,
    ),
    stolarija: saSobom(
      new THREE.MeshPhysicalMaterial({ color: rgb(0.74, 0.73, 0.7), roughness: 0.45, side: THREE.DoubleSide }),
      U,
    ),
    pod: saSobom(
      new THREE.MeshPhysicalMaterial({
        map: T.pod,
        bumpMap: T.pod,
        bumpScale: 0.5,
        roughness: 0.46,
        specularIntensity: 0.8,
      }),
      U,
    ),
    pogled: new THREE.MeshBasicMaterial({ map: T.pogled, side: THREE.DoubleSide }),
  }
  for (const [vrsta, skup] of [
    ['front', boja],
    ['ploca', ploca],
    ['', m],
  ] as const)
    for (const [ime, x] of Object.entries(skup))
      if (x instanceof THREE.Material) x.name = vrsta ? `${vrsta}-${ime}` : ime
  const svi = [
    ...Object.values(boja),
    ...Object.values(ploca),
    ...Object.values(m).filter((x) => x instanceof THREE.Material),
  ]
  let napolju: readonly [number, number, number] = [1, 1, 1]
  return {
    ...m,
    noc: U.noc,
    korito: U.korito,
    okolina(t: THREE.Texture) {
      for (const x of svi) if (x instanceof THREE.MeshPhysicalMaterial && x !== m.led) x.envMap = t
    },
    oboji(i: Izbor) {
      const z = BOJE_ZIDA[i.zid] ?? [1, 1, 1]
      m.zid.color.setRGB(ZID0[0] * z[0], ZID0[1] * z[1], ZID0[2] * z[2])
      m.maska.color.copy(m.zid.color)
      m.pod.color.setRGB(...(BOJE_PODA[i.pod] ?? [1, 1, 1]))
    },
    /** Boja svjetla napolju za ambijent, i koliko ga ostaje uveče. */
    pogledNapolje(b: readonly [number, number, number], izlaganje: number) {
      const j = NAPOLJU / izlaganje ** 0.8
      napolju = [b[0] * j, b[1] * j, b[2] * j]
    },
    postaviPogled(noc: number) {
      const j = 1 - 0.965 * noc
      m.pogled.color.setRGB(napolju[0] * j, napolju[1] * j * (1 - 0.08 * noc), napolju[2] * j * (1 + 0.25 * noc))
    },
    front: (id: string) => boja[id] ?? (boja.kreda as THREE.Material),
    drvenast: (id: string) => id === 'orah' || id === 'hrast',
    radna: (id: string) => ploca[id] ?? (ploca.kamen as THREE.Material),
    obloga: (id: string) =>
      id === 'plocice' ? m.plocice : (ploca[id.replace('obloga-', '')] ?? (ploca.kamen as THREE.Material)),
    metalni: (id: string) => (id === 'crna' ? m.crnoMat : id === 'celik' ? m.celik : m.topao),
  }
}
export const VISINA_PLOCE_M = PLOCA_V
