// Kuhinja uživo: soba je panorama iz Blendera, kuhinja se gradi iz mjera i stoji u njenom svjetlu.
// Blender (x, y, z) -> three (x, z, -y): zid kuhinje je na z=0, kamera je na z>0.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { N8AOPass } from 'n8ao'
import { raspored } from '../web/raspored.js'

const $ = s => document.querySelector(s), V3 = (x, y, z) => new THREE.Vector3(x, y, z)
const SOBA = { x0: -1.3, x1: 4.22, z1: 7.2, h: 2.62 }, C = V3(2.10, 1.35, 2.60), LIN = 1.45, VRH = 2.43, DESNO = 4.2
const slab = matchMedia('(pointer:coarse)').matches || innerWidth < 800, mirno = matchMedia('(prefers-reduced-motion:reduce)').matches
const SUN = { smjer: V3(1, -.46, -.52).normalize(), jacina: 6.4 /* 7 kroz dvije površine stakla */, boja: [1, .86, .70] }

// ---------- podaci ----------
const utex = (u, boja, ponovi) => new Promise((ok, ne) => new THREE.TextureLoader().load(u, t => { t.colorSpace = boja ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (ponovi) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = slab ? 4 : 8; ok(t) }, undefined, ne))
const upolu = async (u, w, h, filter = THREE.LinearFilter) => { // half float RGB -> RGBA tekstura
  const a = new Uint16Array(await (await fetch(u)).arrayBuffer()), b = new Uint16Array(w * h * 4); for (let i = 0; i < w * h; i++) { b[i * 4] = a[i * 3]; b[i * 4 + 1] = a[i * 3 + 1]; b[i * 4 + 2] = a[i * 3 + 2]; b[i * 4 + 3] = 15360 }
  const t = new THREE.DataTexture(b, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = filter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t
}

const platno = $('#platno'), R = new THREE.WebGLRenderer({ canvas: platno, antialias: false, powerPreference: 'high-performance' })
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace
const scena = new THREE.Scene(), kam = new THREE.PerspectiveCamera(38, 1, .05, 60)
let D // ucitani podaci

// ---------- svjetlo u sjenčenju ----------
const U = { // zajedničke vrijednosti za sve materijale kuhinje
  mFront: { value: null }, mGore: { value: null }, mZid: { value: null }, mPloca: { value: null }, mPod: { value: null }, x0: { value: 0 }, xT: { value: 3 }, uC: { value: C }, soba0: { value: V3(SOBA.x0 - .17, 0, 0) }, soba1: { value: V3(SOBA.x1, SOBA.h, SOBA.z1) }, noc: { value: 0 }, ledI: { value: 1 }, ost: { value: 1 }
}
const GL_ZAJ = /* glsl */`
const float OX0=.55, OX1=3.05, OZ0=1.77, OZ1=2.42;
varying vec3 vW; varying vec3 vWN; uniform sampler2D mFront, mGore, mZid, mPloca, mPod; uniform float x0, xT; uniform vec3 uC, soba0, soba1; uniform float noc, ledI, ost;
vec3 danj(){ return mix(vec3(1.),vec3(.44,.36,.30),noc); }
// LED traka ispod visećih elemenata: duga tanka svjetiljka, izračunata tačno po dužini
vec3 led(vec3 p, vec3 n){ if(p.y>1.44||noc<.01) return vec3(0.); vec2 l=vec2(1.446-p.y,.343-p.z); float r=max(length(l),.03); vec2 d=l/r; float c=max(dot(n.yz,d),0.)*(.35+.65*d.x);
  float a=p.x-x0, b=xT-p.x, k=.5*(a/sqrt(r*r+a*a)+b/sqrt(r*r+b*b)); if(p.y<.9){ float q=.343+.526/(1.446-p.y)*(p.z-.343); c*=smoothstep(.60,.70,q); }
  return vec3(1.,.66,.36)*max(k,0.)*c/r*noc*ledI*1.25; }
vec3 kutija(vec3 p, vec3 r){ vec3 a=(soba0-p)/r, b=(soba1-p)/r, m=max(a,b); float t=min(min(m.x,m.y),m.z); return normalize(p+r*max(t,.01)-uC); }
float na(float a, float b){ return a/sqrt(a*a+b*b+1e-6); }
// svjetlo prazne sobe na ovom mjestu (izračunato u Blenderu), za lica prema sobi i vodoravne ploče
vec3 svjetlo(vec3 p, vec3 n, vec3 E){ vec2 u=vec2((p.x+.05)/4.3, p.y/2.5); vec3 e=E; float pr=smoothstep(.1,.95,n.z), go=smoothstep(.1,.95,n.y);
  if(pr>0.){ vec3 f=texture2D(mFront,u).rgb, g=texture2D(mGore,u).rgb, z=texture2D(mZid,u).rgb; vec3 s=mix(z,mix(g,f,smoothstep(.40,.58,p.z)),smoothstep(.05,.34,p.z)); e=mix(e,s*6.2832,pr); }
  if(go>0.&&p.y<.05) return texture2D(mPod,vec2((p.x-soba0.x-.17)/(soba1.x-soba0.x-.17),1.-p.z/7.2)).rgb*6.2832;
  if(go>0.){ e=mix(e,texture2D(mPloca,vec2(u.x,clamp(1.-p.z/2.8,0.,1.))).rgb*6.2832,go); } return e; }
// koliko neba i sobe zaklanjaju viseći elementi, ostrvo i visoki elementi (tačna formula za dugu traku)
float zaklon(vec3 p, vec3 n){ float b=0., sb=0., t=p.z, pr=smoothstep(.1,.95,n.z), go=smoothstep(.1,.95,n.y); // meko između lica, da okrugli predmeti nemaju ivicu
  bool pod=p.x>x0-.02&&p.x<xT+.02; float ivica=smoothstep(x0-.35,x0+.35,p.x);
  if(pr>0.){ if(t<.1&&p.y<${LIN}&&pod){ float h=${LIN}-p.y; b=.5*(1.-na(h,.362))*ivica; b+=.28*(1.-na(xT-p.x,.6)); }
    else if(t>.5&&t<.75&&p.y<1.2){ float d=1.15; float o=ost*smoothstep(.2,1.,p.x)*(1.-smoothstep(2.6,3.4,p.x)); b=.5*(na(.92-p.y,d)+na(p.y,d))*o; }
    else if(t>2.&&p.y<.9){ b=.5*(1.-na(.9-p.y,.29)); } sb+=b*pr; b=0.; }
  if(go>0.&&p.y<.05){ // pod: donji elementi, ostrvo sa obje strane i visoki elementi
    float k=smoothstep(x0-.5,x0+.4,p.x), o=ost*smoothstep(OX0-.45,OX0+.45,p.x)*(1.-smoothstep(OX1-.45,OX1+.45,p.x));
    if(t<OZ0) b=.5*(1.-na(max(t-.60,0.),1.05))*k+.5*(1.-na(max(OZ0-t,0.),.9))*o; else if(t>OZ1) b=.5*(1.-na(max(t-OZ1,0.),.9))*o; else b=o>.5?1.:.5*ost*(1.-na(p.x<OX0?OX0-p.x:p.x-OX1,.9)); b=min(b,1.); }
  else if(go>0.&&t<.7&&p.y<1.2&&pod){ float H=${LIN}-p.y, W=.375; b=t<W?.5*(na(W-t,H)+na(t,H)):.5*(na(t,H)-na(t-W,H)); b*=ivica; }
  sb+=b*go; return 1.-min(sb,1.)*.86; }
`
function u_svjetlo(m, dodatno) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nvW=(modelMatrix*q_).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GL_ZAJ)
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', 'reflectVec = kutija( vW, transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ) );'))
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n{ vec3 nW=normalize(vWN); float zk=zaklon(vW,nW); iblIrradiance=svjetlo(vW,nW,iblIrradiance)*zk*danj()+led(vW,nW); radiance*=mix(1.,zk,.75)*danj(); }')
    if (dodatno) dodatno(s)
  }
  return m
}

// ---------- soba od panorame ----------
function sobaMat(boja = new THREE.Color(1, 1, 1), okno = 0) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { pano: { value: D.pano }, amb: { value: D.amb }, uC: { value: C }, sm: { value: SUN.smjer.clone().negate() }, sj: { value: SUN.jacina * SUN.boja[1] / Math.PI }, noc: U.noc, tint: { value: boja }, okno: { value: okno } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vWN; uniform sampler2D pano, amb; uniform vec3 uC, sm, tint; uniform float sj, noc, okno;
      vec3 raz(vec3 c){ return .18*exp2(c*13.-7.5); }`)
      .replace('#include <opaque_fragment>', `
      vec3 d=normalize(vW-uC); vec2 u=vec2(.5+atan(d.x,-d.z)/6.2831853, .5+asin(clamp(d.y,-1.,1.))/3.1415927);
      vec2 dx=dFdx(u), dy=dFdy(u); if(abs(dx.x)>.5)dx.x-=sign(dx.x); if(abs(dy.x)>.5)dy.x-=sign(dy.x);
      vec3 L=raz(textureGrad(pano,u,dx,dy).rgb), A=raz(texture2D(amb,u).rgb); float c=max(dot(normalize(vWN),sm),0.);
      float s=c>.02?clamp(reflectedLight.directDiffuse.g/(sj*c),0.,1.):1.;
      outgoingLight=okno>.5?L*mix(vec3(1.),vec3(.030,.050,.092),noc):mix(mix(min(L,A*1.12),L,s),A*.98,smoothstep(.55,1.,noc))*mix(vec3(1.),vec3(.40,.325,.27),noc)*tint;
      #include <opaque_fragment>`)
  }
  return m
}
function napraviSobu() {
  const m = sobaMat(), mz = sobaMat(ZID), mo = sobaMat(undefined, 1), g = new THREE.Group(), { x0, x1, z1, h } = SOBA, P0 = .55, P1 = 4.95, PV = 2.48, X = x0 - .17
  const ravan = (a, b, c, m = mz) => { const n = 24, G = new THREE.BufferGeometry(), v = [], ix = [], nn = new THREE.Vector3().crossVectors(b, c).normalize(), N = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { v.push(a.x + b.x * i / n + c.x * j / n, a.y + b.y * i / n + c.y * j / n, a.z + b.z * i / n + c.z * j / n); N.push(nn.x, nn.y, nn.z) } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = i * (n + 1) + j; ix.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2) } G.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setIndex(ix); const o = new THREE.Mesh(G, m); o.receiveShadow = true; g.add(o); return o }
  const w = x1 - x0
  const dno = ravan(V3(x0, 0, z1), V3(w, 0, 0), V3(0, 0, -z1)); { const q = dno.geometry.attributes.position, uv = new Float32Array(q.count * 2); for (let i = 0; i < q.count; i++) { uv[i * 2] = q.getX(i) * .42; uv[i * 2 + 1] = -q.getZ(i) * .42 } dno.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); dno.material = MAT.pod }
  ravan(V3(x0, h, 0), V3(w, 0, 0), V3(0, 0, z1), m); ravan(V3(x0, 0, 0), V3(w, 0, 0), V3(0, h, 0)); ravan(V3(x1, 0, 0), V3(0, 0, z1), V3(0, h, 0)); ravan(V3(x1, 0, z1), V3(-w, 0, 0), V3(0, h, 0))
  ravan(V3(x0, 0, P0), V3(0, 0, -P0), V3(0, h, 0)); ravan(V3(x0, 0, z1), V3(0, 0, P1 - z1), V3(0, h, 0)); ravan(V3(x0, PV, P1), V3(0, 0, P0 - P1), V3(0, h - PV, 0))
  ravan(V3(X, 0, P1), V3(0, 0, P0 - P1), V3(0, PV, 0), mo); ravan(V3(X, 0, P0), V3(x0 - X, 0, 0), V3(0, PV, 0)); ravan(V3(x0, 0, P1), V3(X - x0, 0, 0), V3(0, PV, 0)); ravan(V3(X, 0, P1), V3(x0 - X, 0, 0), V3(0, 0, P0 - P1)); ravan(V3(X, PV, P0), V3(x0 - X, 0, 0), V3(0, 0, P1 - P0))
  // nevidljivi zid i ram prozora: samo bacaju sjenku
  const nv = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), kv = (a, b, c, d, e, f) => { const o = new THREE.Mesh(new THREE.BoxGeometry(b - a, d - c, f - e), nv); o.position.set((a + b) / 2, (c + d) / 2, (e + f) / 2); o.castShadow = true; g.add(o) }
  const VIS = h + 4 /* da sunce ne preskoči zid */; kv(x0 - .3, x0 - .01, 0, VIS, -2.5, P0); kv(x0 - .3, x0 - .01, 0, VIS, P1, z1 + 2.5); kv(x0 - .3, x0 - .01, PV, VIS, P0, P1); const wd = (P1 - P0) / 3; for (let i = 0; i < 4; i++) kv(X - .038, X + .038, 0, PV, P0 + i * wd - (i ? .04 : 0), P0 + i * wd + (i == 3 ? 0 : .04))
  scena.add(g)
}

// ---------- gradnja kuhinje ----------
const ZID = new THREE.Color(1, 1, 1), ZIDOVI = { bijela: [1, 1, 1], pijesak: [.93, .82, .67], siva: [.70, .73, .75], zelena: [.70, .77, .66] }, PODOVI = { hrast: [1, 1, 1], tamni: [.27, .21, .165], sivi: [.80, .88, .98] }
const MAT = {}, BOJE = { orah: 'Orah', hrast: 'Svijetli hrast', maslina: 'Maslinasta', plava: 'Plava', kreda: 'Kreda', tamna: 'Tamna i orah' }, frontMat = () => MAT[{ hrast: 'hrastFront', tamna: 'antracit' }[stanje.boja] || stanje.boja]
function materijali() {
  const env = D.env, sm = o => { const m = new THREE.MeshPhysicalMaterial({ envMap: env, ...o }); return m }
  MAT.orah = u_svjetlo(sm({ map: D.orah, bumpMap: D.orah, bumpScale: .35, roughness: .43, specularIntensity: .9 }))
  MAT.pod = u_svjetlo(sm({ map: D.pod, bumpMap: D.pod, bumpScale: .5, roughness: .46, specularIntensity: .8 }))
  MAT.hrastFront = u_svjetlo(sm({ map: D.orah, bumpMap: D.orah, bumpScale: .3, roughness: .5, color: new THREE.Color().setRGB(2.3, 2.95, 3.2) })); MAT.plava = u_svjetlo(sm({ color: new THREE.Color(0x65727f), roughness: .5 })); MAT.antracit = u_svjetlo(sm({ color: new THREE.Color(0x2c2f31), roughness: .5 }))
  MAT.maslina = u_svjetlo(sm({ color: new THREE.Color(0x646a52), roughness: .52 })); MAT.kreda = u_svjetlo(sm({ color: new THREE.Color(0xdcd8cf), roughness: .5 }))
  MAT.kamen = u_svjetlo(sm({ map: D.kamen, roughness: .30 })); MAT.kamenTamni = u_svjetlo(sm({ map: D.kamen, color: new THREE.Color().setRGB(.115, .118, .125), roughness: .34 })); MAT.travertin = u_svjetlo(sm({ map: D.kamen, color: new THREE.Color().setRGB(.86, .72, .55), roughness: .46 })); MAT.plocaHrast = u_svjetlo(sm({ map: D.pod, color: new THREE.Color().setRGB(1.25, 1.08, .86), roughness: .5 })); MAT.bronza = u_svjetlo(sm({ color: new THREE.Color().setRGB(.045, .036, .029), roughness: .38, metalness: .85 })); MAT.tamno = u_svjetlo(sm({ color: new THREE.Color().setRGB(.02, .018, .017), roughness: .7 }))
  MAT.crno = u_svjetlo(sm({ color: new THREE.Color().setRGB(.006, .006, .007), roughness: .06 })); MAT.topao = u_svjetlo(sm({ color: new THREE.Color().setRGB(.33, .235, .15), roughness: .26, metalness: 1 })); MAT.celik = u_svjetlo(sm({ color: new THREE.Color().setRGB(.42, .40, .37), roughness: .3, metalness: 1 }))
  MAT.zid = u_svjetlo(sm({ color: new THREE.Color().setRGB(.735, .715, .68), roughness: .95 })); MAT.keramika = u_svjetlo(sm({ color: new THREE.Color().setRGB(.77, .74, .68), roughness: .32 })); MAT.keramika2 = u_svjetlo(sm({ color: new THREE.Color().setRGB(.115, .095, .078), roughness: .55 })); MAT.hrast = u_svjetlo(sm({ color: new THREE.Color().setRGB(.40, .27, .16), roughness: .6 })); MAT.staklo = sm({ color: new THREE.Color().setRGB(.20, .15, .02), roughness: .08, envMap: env }); u_svjetlo(MAT.staklo)
  MAT.led = sm({ color: 0x000000, emissive: new THREE.Color().setRGB(1, .72, .44), emissiveIntensity: 0, roughness: 1 }); MAT.crnaMat = u_svjetlo(sm({ color: new THREE.Color().setRGB(.012, .012, .013), roughness: .42, metalness: .2 }))
  { const c = document.createElement('canvas'); c.width = 384; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#c9c5bc'; x.fillRect(0, 0, 384, 256); for (let i = 0; i < 12; i++) { const v = 236 + ((i * 7) % 5) * 3; x.fillStyle = `rgb(${v},${v - 2},${v - 8})`; x.fillRect(i * 32 + 1.5, 1.5, 29, 253) } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; MAT.plocice = u_svjetlo(sm({ map: t, bumpMap: t, bumpScale: .6, roughness: .16 })) }
  MAT.list = u_svjetlo(sm({ color: new THREE.Color().setRGB(.055, .085, .032), roughness: .5, side: THREE.DoubleSide })); MAT.limun = u_svjetlo(sm({ color: new THREE.Color().setRGB(.80, .56, .075), roughness: .42 }))
}
let kuh = null, ladice = [], stanje = { boja: 'orah', ploca: 'kamen', obloga: 'kamen', rucka: 'zlijeb', slavina: 'bronza', zid: 'bijela', pod: 'hrast', led: true, ostrvo: true, W: 4.2, red: null }
const PLOCE = { kamen: 'kamen', travertin: 'travertin', tamni: 'kamenTamni', hrast: 'plocaHrast' }, ploca = () => MAT[PLOCE[stanje.ploca]], slav = () => MAT[{ bronza: 'topao', crna: 'crnaMat', celik: 'celik' }[stanje.slavina]]
const uvOrah = (p, n) => Math.abs(n.x) > .7 ? [(n.x < 0 ? -(.6 - p.z) : 4.2 + .6 - p.z) / 4.2, p.y / 2.4] : Math.abs(n.y) > .7 ? [p.x / 4.2, (p.y - p.z + .6) / 2.4] : [p.x / 4.2, p.y / 2.4]
const uvKamen = (p, n) => n.z > .7 && p.z > .3 ? [p.x / 3.2, (.05 - (.92 - p.y)) / 1.8] : Math.abs(n.z) > .7 ? [p.x / 3.2, (.67 + p.y - .92) / 1.8] : [p.x / 3.2, (.67 - p.z) / 1.8]
const uvKamenO = (p, n) => { const s = p.x - .55 + .35, v = -p.z + 2.9; if (Math.abs(n.x) > .7) { const a = .92 - p.y; return [((p.x < 1.5 ? -a : 2.5 + a) + .35) / 3.2, 1 - v / 1.8] } return Math.abs(n.z) > .7 ? [s / 3.2, 1 - (.2 + p.y - .92) / 1.8] : [s / 3.2, 1 - v / 1.8] }
function kv(gr, mat, x0, x1, y0, y1, z0, z1, { r = .001, uv = null, sj = true } = {}) { // kvadar sa sitno zaobljenim ivicama
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, G = r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d); G.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  if (uv) { const g = G.index ? G.toNonIndexed() : G, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, p = V3(), n = V3(), q = V3(); for (let i = 0; i < P.count; i += 3) { n.set(0, 0, 0); for (let j = 0; j < 3; j++) n.add(q.fromBufferAttribute(N, i + j)); n.normalize(); for (let j = 0; j < 3; j++) { p.fromBufferAttribute(P, i + j); const t = uv(p, n); T.setXY(i + j, t[0], t[1]) } } const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = sj; gr.add(o); return o }
  const o = new THREE.Mesh(G, mat); o.castShadow = o.receiveShadow = sj; gr.add(o); return o
}
const meko = (p, k = 7) => { const q = [p[0], ...p, p[p.length - 1]], r = [], c = (a, b, d, e, t) => .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3); for (let i = 1; i < q.length - 2; i++) for (let j = 0; j < k; j++) r.push([Math.max(0, c(q[i - 1][0], q[i][0], q[i + 1][0], q[i + 2][0], j / k)), c(q[i - 1][1], q[i][1], q[i + 1][1], q[i + 2][1], j / k)]); return [...r, p[p.length - 1]] }
const lat = (gr, mat, prof, x, y, z, seg = 48) => { const o = new THREE.Mesh(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), seg), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; gr.add(o); return o }
const cijev = (gr, mat, T, r, seg = 40) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(T.map(t => V3(...t))), seg, r, 10), mat); o.castShadow = o.receiveShadow = true; gr.add(o); return o }

function ram(gr, x0, x1, y0, y1, z) { // ramovani front: uzak okvir ispred ploče
  if (stanje.boja !== 'plava' || x1 - x0 < .2) return; const w = Math.min(.062, (y1 - y0) * .2), k = (a, b, c, d) => kv(gr, frontMat(), a, b, c, d, z - .001, z + .009, { r: .0012 }); k(x0, x0 + w, y0, y1); k(x1 - w, x1, y0, y1); k(x0 + w, x1 - w, y0, y0 + w); k(x0 + w, x1 - w, y1 - w, y1)
}
function rucka(gr, a, b, y, z) { // tanka šipka na dva nosača
  if (stanje.rucka === 'zlijeb') return; const m = stanje.rucka === 'crna' ? MAT.crnaMat : MAT.topao, l = Math.min(.30, (b - a) * .5), c = (a + b) / 2
  const o = [kv(gr, m, c - l / 2, c + l / 2, y - .005, y + .005, z + .024, z + .034, { r: .002 }), kv(gr, m, c - l / 2 + .02, c - l / 2 + .028, y - .004, y + .004, z, z + .026, { r: 0 }), kv(gr, m, c + l / 2 - .028, c + l / 2 - .02, y - .004, y + .004, z, z + .026, { r: 0 })]; if (gr.userData.u !== undefined) o.forEach(q => { q.userData.ladica = gr })
}
function sagradi() {
  ZID.setRGB(...ZIDOVI[stanje.zid]); MAT.zid.color.setRGB(.735, .715, .68).multiply(ZID); MAT.pod.color.setRGB(...PODOVI[stanje.pod]); U.ledI.value = stanje.led ? 1 : 0; U.ost.value = stanje.ostrvo ? 1 : 0; MAT.led.emissiveIntensity = stanje.led ? U.noc.value * 9 : 0
  if (kuh) { scena.remove(kuh); kuh.traverse(o => o.geometry?.dispose()) }
  const g = kuh = new THREE.Group(), F = .003, dr = frontMat(), uv = stanje.boja === 'orah' || stanje.boja === 'hrast' ? uvOrah : null, dvije = stanje.boja === 'tamna', drG = dvije ? MAT.orah : dr, uvG = dvije ? uvOrah : uv; ladice = []
  const xL = DESNO - stanje.W, xT = 3.0, { niz: osnovni, popuna } = raspored(xT - xL), zbir = r => r.reduce((a, e) => a + e.s, 0), niz = stanje.red && Math.abs(zbir(stanje.red) - zbir(osnovni)) < .001 ? stanje.red : osnovni; if (niz === osnovni) stanje.red = null; U.x0.value = xL; U.xT.value = xT; stanje.niz = niz; stanje.popuna = popuna
  const front = (gr, x0, x1, y0, y1, z = .60) => { const v = z === .375; kv(gr, v ? drG : dr, x0 + F / 2, x1 - F / 2, y0 + F / 2, y1 - F / 2, z - .019, z, { r: .0011, uv: v ? uvG : uv }); ram(gr, x0 + F / 2, x1 - F / 2, y0 + F / 2, y1 - F / 2, z); if (x1 - x0 > .2) rucka(gr, x0, x1, y1 === VRH ? y0 + .05 : y1 - .05, z) }
  // trupovi i žlijeb
  kv(g, MAT.tamno, xL + .004, 3.0, .09, .898, .002, .545, { r: 0 }); kv(g, MAT.tamno, 3.0, 4.196, .09, VRH, .002, .575, { r: 0 }); kv(g, MAT.bronza, xL, DESNO, 0, .092, .52, .535, { r: 0 }); kv(g, MAT.bronza, xL, 3.0, .855, .899, .546, .566, { r: 0 }); kv(g, MAT.bronza, 3.583, 3.617, .095, VRH, .576, .586, { r: 0 })
  let x = xL + popuna; if (popuna > .002) { front(g, xL, x, .095, .862); front(g, xL, x, LIN, VRH, .375) }
  const D0 = .095, D1 = .862
  for (const e of niz) {
    const a = x, b = x + e.s; x = b
    if (e.v === 'ladice') { kv(g, MAT.bronza, a + .002, b - .002, .455, .505, .546, .566, { r: 0 }); ladica(g, a, b, D0, .465, dr, uv, 0); ladica(g, a, b, .495, D1, dr, uv, e.s >= .6 ? 1 : 0) }
    else if (e.v === 'sudopera' && e.s > .65) { front(g, a, (a + b) / 2, D0, D1); front(g, (a + b) / 2, b, D0, D1) } else front(g, a, b, D0, D1)
    if (e.v === 'sudopera') sudopera(g, (a + b) / 2, Math.min(.54, e.s - .1))
    const m = e.s > .65 ? 2 : 1; for (let i = 0; i < m; i++) front(g, a + e.s * i / m, a + e.s * (i + 1) / m, LIN, VRH, .375)
  }
  front(g, 3.0, 3.585, D0, D1); front(g, 3.0, 3.585, 1.459, VRH); front(g, 3.615, 4.2, D0, D1); front(g, 3.615, 4.2, D1, VRH)
  kv(g, dr, xL - .019, xL, 0, .9, .001, .6, { uv }); kv(g, drG, xL - .019, xL, LIN, VRH, .001, .375, { uv: uvG }); kv(g, dr, 2.9985, 3.0, .89, VRH, .001, .5995, { r: 0, uv }); kv(g, drG, xL, 2.999, LIN, LIN + .018, .052, .354, { r: 0, uv: uvG }); kv(g, drG, xL, 2.999, LIN + .02, VRH, .002, .354, { r: 0, uv: uvG })
  kv(g, MAT.led, xL + .01, 2.99, LIN - .0128, LIN - .0122, .337, .349, { r: 0, sj: false }); kv(g, MAT.keramika, xL, 2.998, LIN - .0125, LIN - .0032, .336, .350, { r: 0 }); kv(g, MAT.bronza, xL, 2.998, LIN - .003, LIN + .001, .332, .352, { r: 0 })
  const sx = stanje.sud; kv(g, ploca(), xL - .021, 2.998, .90, .92, .0005, .622, { r: .0016, uv: uvKamen }); kv(g, stanje.obloga === 'plocice' ? MAT.plocice : MAT[PLOCE[stanje.obloga]], xL - .002, 2.998, .9208, LIN + .002, .0005, .0125, { r: 0, uv: stanje.obloga === 'plocice' ? p => [p.x / .6, (p.y - .9208) / .265] : uvKamen })
  kv(g, MAT.crno, 3.003, 3.582, .8645, 1.3515, .578, .602, { r: .0015 }); kv(g, MAT.crno, 3.003, 3.582, 1.3545, 1.4565, .578, .602, { r: .0015 }); kv(g, MAT.topao, 3.003, 3.582, 1.3495, 1.3535, .6, .6035, { r: 0 })
  kv(g, MAT.zid, xL - .019, 3.0, VRH + .011, SOBA.h, .001, .36, { r: .002 }); kv(g, MAT.zid, 3.0, 4.23, VRH + .011, SOBA.h, .001, .585, { r: .002 }); kv(g, MAT.tamno, xL, 4.2, VRH, VRH + .012, .05, .33, { r: 0 }); kv(g, MAT.tamno, 4.2, 4.219, 0, VRH, .55, .575, { r: 0 })
  if (stanje.ostrvo) ostrvo(g, dr, uv); zivot(g, xL); scena.add(g); prekini = 0; kota()
  document.dispatchEvent(new CustomEvent('kuhinja', { detail: { ...stanje, niz: niz.map(e => ({ ...e })), popuna } }))
}
function sudopera(g, x, w) { // korito je crna udubina: ploča se ne siječe, nego se na nju spušta tanak rub i dno u sjenci
  stanje.sud = x; const y = .9205, z0 = .135, z1 = .505; kv(g, MAT.celik, x - w / 2, x + w / 2, y - .0003, y + .0006, z0, z1, { r: 0, sj: false }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w - .012, z1 - z0 - .012), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 p; varying vec3 k; void main(){ vec4 q=modelMatrix*vec4(position,1.); p=position; k=q.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 p; varying vec3 k; uniform vec2 v; void main(){ vec3 d=normalize(vec3(k.x,-k.z,k.y)); vec3 a=vec3(p.xy,0.); vec2 m=(sign(d.xy)*v-a.xy)/d.xy; float t=min(min(m.x,m.y),-.20/d.z); vec3 q=a+d*t; float s=exp(q.z*9.); vec3 c=vec3(.120,.106,.088)*(.10+.90*s); if(abs(m.x-t)<1e-5) c*=d.x>0.?1.15:.55; if(t<m.x-1e-5&&t<m.y-1e-5){ float o=min(min(v.x-abs(q.x),v.y-abs(q.y))/.10,1.); c=vec3(.044,.039,.033)*(.45+.55*sqrt(max(o,0.))); c+=vec3(.05)*smoothstep(.021,.019,length(q.xy))*smoothstep(.012,.02,length(q.xy)); } gl_FragColor=vec4(c,1.); }`, uniforms: { v: { value: new THREE.Vector2((w - .012) / 2, (z1 - z0 - .012) / 2) } } }))
  m.rotation.x = -Math.PI / 2; m.position.set(x, y + .0009, (z0 + z1) / 2); g.add(m)
  const c = .066; lat(g, slav(), [[0, 0], [.026, 0], [.026, .006], [.019, .009], [.019, .075], [.0135, .08], [.0135, .1], [0, .1]], x, .92, c, 32); cijev(g, slav(), [[x, 1.0, c], [x, 1.12, c], [x, 1.21, c], [x, 1.285, c + .035], [x, 1.325, c + .115], [x, 1.30, c + .195], [x, 1.22, c + .235], [x, 1.165, c + .236]], .0115, 64); cijev(g, slav(), [[x + .018, .968, c], [x + .085, .986, c]], .0055, 4)
}
function ladica(g, a, b, y0, y1, dr, uv, puna) {
  const l = new THREE.Group(), F = .003; kv(l, dr, a + F / 2, b - F / 2, y0 + F / 2, y1 - F / 2, .581, .6, { r: .0011, uv }); ram(l, a + F / 2, b - F / 2, y0 + F / 2, y1 - F / 2, .6)
  const x0 = a + .021, x1 = b - .021, z0 = .075, z1 = .581, yb = y0 + .045, H = Math.min(.18, y1 - y0 - .10), u = new THREE.Group(); u.visible = false
  kv(u, MAT.hrast, x0, x1, yb, yb + .012, z0, z1, { r: 0 }); kv(u, MAT.bronza, x0 - .0, x0 + .013, yb, yb + H, z0, z1, { r: .001 }); kv(u, MAT.bronza, x1 - .013, x1, yb, yb + H, z0, z1, { r: .001 }); kv(u, MAT.bronza, x0, x1, yb, yb + H, z0, z0 + .013, { r: .001 })
  if (puna) { const y = yb + .012, w = x1 - x0; const tanjir = [[0, .004], ...meko([[.07, .004], [.115, .016], [.128, .022], [.1275, .0245], [.114, .0195], [.07, .008]], 4), [0, .008]], cin = [[0, 0], ...meko([[.035, 0], [.040, .005], [.066, .03], [.078, .055], [.0765, .056], [.062, .033], [.035, .010]], 4), [0, .009]]
    for (let i = 0; i < 6; i++) { lat(u, MAT.keramika, tanjir, x0 + .16, y + i * .0085, .42); if (w > .6) lat(u, MAT.keramika2, tanjir, x0 + .44, y + i * .0085, .42) } for (let i = 0; i < 3; i++) { lat(u, MAT.keramika, cin, x0 + .11, y + i * .016, .19); lat(u, MAT.keramika2, cin, x0 + .29, y + i * .016, .19); if (w > .6) lat(u, MAT.keramika, cin, x0 + .47, y + i * .016, .19) }
    if (w > .7) { kv(u, MAT.hrast, x1 - .22, x1 - .213, y, y + .06, z0 + .02, z1 - .01, { r: 0 }); for (let i = 0; i < 7; i++) kv(u, MAT.celik, x1 - .195 + i * .024, x1 - .183 + i * .024, y + .004, y + .008, .22, .22 + .20 + (i % 3) * .015, { r: .0018 }) } }
  l.add(u); g.add(l); l.userData = { t: 0, cilj: 0, u, s: b - a, puna }; l.children[0].userData.ladica = l; if (b - a > .2) rucka(l, a, b, y1 - .05, .6); ladice.push(l)
}
function ostrvo(g, dr, uv) {
  const x0 = .55, x1 = 3.05, z0 = 1.75, z1 = 2.70, zp = z1 - .29; kv(g, MAT.tamno, x0 + .021, x1 - .021, .09, .898, z0 + .056, zp - .02, { r: 0 }); kv(g, MAT.bronza, x0 + .021, x1 - .021, 0, .09, zp - .065, zp - .05, { r: 0 }); kv(g, MAT.bronza, x0 + .021, x1 - .021, 0, .09, z0 + .07, z0 + .085, { r: 0 }); kv(g, MAT.bronza, x0 + .021, x1 - .021, .855, .899, z0 + .034, z0 + .054, { r: 0 })
  const w = (x1 - x0 - .044) / 4, uo = uv && ((p, n) => [(p.x + .9) / 4.2, 1 - p.y / 2.4]); for (let i = 0; i < 4; i++) { const a = x0 + .022 + i * w; kv(g, dr, a + .0015, a + w - .0015, .0935, .896, zp - .019, zp, { uv: uo }); ram(g, a + .0015, a + w - .0015, .0935, .896, zp); kv(g, dr, a + .0015, a + w - .0015, .0935, .465, z0 + .015, z0 + .034, { uv: uo }); kv(g, dr, a + .0015, a + w - .0015, .495, .862, z0 + .015, z0 + .034, { uv: uo }) }
  kv(g, ploca(), x0, x1, .90, .92, z0, z1, { r: .0016, uv: uvKamenO }); kv(g, ploca(), x0, x0 + .02, 0, .8998, z0, z1, { r: .0016, uv: uvKamenO }); kv(g, ploca(), x1 - .02, x1, 0, .8998, z0, z1, { r: .0016, uv: uvKamenO })
  kv(g, MAT.crno, 1.42, 2.20, .9202, .9246, 1.79, 2.30, { r: .0014 }); kv(g, MAT.tamno, 1.755, 1.865, .9246, .9288, 1.85, 2.24, { r: .001 })
}
function zivot(g, xL) { // predmeti nikad ne stoje preko sudopere
  let sx = 9, hw = 0, x0 = DESNO - stanje.W + stanje.popuna; for (const e of stanje.niz) { if (e.v === 'sudopera') { sx = x0 + e.s / 2; hw = Math.min(.54, e.s - .1) / 2 + .03 } x0 += e.s }
  const slob = (x, r) => Math.abs(x - sx) > hw + r, bx = [2.36, 2.5, sx + hw + .14, sx - hw - .16].find(x => x - .13 > xL && x + .13 < 2.67 && slob(x, .13)), y = .9202
  if (slob(2.76, .075)) { lat(g, MAT.keramika, [[0, 0], ...meko([[.04, 0], [.05, .004], [.066, .03], [.075, .075], [.066, .122], [.04, .157], [.027, .18], [.0285, .203], [.0275, .206], [.0255, .203], [.024, .18], [.03, .158]])], 2.76, y, .21, 64)
  let s = 3; const r = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647) }, L = []; for (let i = 0; i < 7; i++) { const a = 2 * Math.PI * i / 7 + r(-.4, .4), h = r(.3, .5), n = r(.1, .26), T = []; for (let j = 0; j < 7; j++) { const t = j / 6; T.push([2.76 + Math.cos(a) * n * t ** 1.5, y + .17 + h * t - .06 * t * t, .21 + Math.sin(a) * n * t ** 1.5]) } cijev(g, MAT.hrast, T, .0016, 16); for (let j = 0; j < 26; j++) { const t = r(.28, 1) * 6, k = Math.min(5, t | 0), P = V3(...T[k]).lerp(V3(...T[k + 1]), t - k), sm = V3(...T[k + 1]).sub(V3(...T[k])).normalize(), b = r(0, 6.28), d = sm.clone().cross(V3(Math.cos(b), .3, Math.sin(b))).normalize().addScaledVector(sm, .55).normalize(), w = d.clone().cross(V3(r(-1, 1), 1, r(-1, 1))).normalize(), l = r(.035, .058), W = l * .11, A = P.clone(), B = P.clone().addScaledVector(d, l * .35), C2 = P.clone().addScaledVector(d, l * .7), E = P.clone().addScaledVector(d, l); L.push(A, B.clone().addScaledVector(w, W), B.clone().addScaledVector(w, -W), B.clone().addScaledVector(w, W), C2.clone().addScaledVector(w, W * .85), C2.clone().addScaledVector(w, -W * .85), B.clone().addScaledVector(w, W), C2.clone().addScaledVector(w, -W * .85), B.clone().addScaledVector(w, -W), C2.clone().addScaledVector(w, W * .85), E, C2.clone().addScaledVector(w, -W * .85)) } }
  const G = new THREE.BufferGeometry().setFromPoints(L); G.computeVertexNormals(); const o = new THREE.Mesh(G, MAT.list); o.castShadow = o.receiveShadow = true; g.add(o) }
  if (bx != null) { lat(g, MAT.keramika2, [[0, 0], ...meko([[.048, 0], [.054, .006], [.1, .035], [.128, .072], [.1265, .0745], [.124, .072], [.096, .04], [.05, .016]]), [0, .014]], bx, y, .27, 64); for (const [a, b, h] of [[-.04, .012, .052], [.036, .034, .052], [.012, -.042, .054], [0, .008, .098]]) { const q = lat(g, MAT.limun, meko([[0, -.04], [.005, -.039], [.012, -.033], [.024, -.02], [.029, 0], [.024, .02], [.012, .033], [.006, .04], [0, .042]], 4), bx + a, y + h, .27 + b, 24); q.rotation.set(1.3 + a * 9, b * 20, a * 30) } }
  const X = xL + .36; if (slob(X, .15)) { const d = lat(g, MAT.hrast, [[0, 0], [.146, 0], [.15, .004], [.15, .016], [.146, .02], [0, .02]], X, y + .15, .055, 64); d.rotation.x = 80 * Math.PI / 180 }
  if (slob(xL + .17, .035)) lat(g, MAT.staklo, [[0, 0], [.031, 0], [.033, .004], [.033, .15], [.0315, .16], [.028, .17], [.02, .181], [.0145, .192], [.0125, .205], [.012, .235], [.0145, .237], [.0145, .247], [0, .247]], xL + .17, y, .13)
}

// ---------- izlaz: ista tabela boja kao za rendere ----------
const Boje = { uniforms: { tDiffuse: { value: null }, tab: { value: null }, vr: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse, tab; uniform float vr;
  vec3 t(vec3 c){ c=clamp(c,0.,1.)*31.; float b=floor(c.b); vec2 u=vec2((c.r+.5)/1024.,(c.g+.5)/32.); return mix(texture2D(tab,u+vec2(b/32.,0.)).rgb, texture2D(tab,u+vec2(min(b+1.,31.)/32.,0.)).rgb, c.b-b); }
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+vr)*43758.5453); }
  void main(){ vec3 c=max(texture2D(tDiffuse,v).rgb,vec3(1e-6)); vec3 o=t((log2(c/.18)+8.)/14.); o+=(h(gl_FragCoord.xy)-.5)*.012; gl_FragColor=vec4(o,1.); }` }
const komp = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: slab ? 2 : 4 })), ao = new N8AOPass(scena, kam, 4, 4), bp = new ShaderPass(Boje)
Object.assign(ao.configuration, { aoRadius: .55, distanceFalloff: .6, intensity: 2.4, gammaCorrection: false, halfRes: slab, depthAwareUpsampling: true, color: new THREE.Color(0, 0, 0) }); ao.setQualityMode(slab ? 'Performance' : 'Medium'); bp.renderToScreen = true; ao.beautyRenderTarget.samples = slab ? 2 : 4
// Kad slika stoji, svaki novi kadar je pomjeren za djelić piksela i djelić sunca; prosjek daje glatke ivice i meke sjenke
class Dotjeraj extends Pass {
  constructor() { super(); const T = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = T(); this.b = T(); this.n = 0
    this.m = new THREE.ShaderMaterial({ uniforms: { nov: { value: null }, star: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D nov, star; uniform float k; void main(){ vec3 n=min(texture2D(nov,u).rgb,vec3(24.)); gl_FragColor=vec4(k>.999?n:mix(texture2D(star,u).rgb,n,k),1.); }', depthTest: false, depthWrite: false }); this.q = new FullScreenQuad(this.m) }
  setSize(w, h) { this.a.setSize(w, h); this.b.setSize(w, h) }
  render(R, izlaz, ulaz) { const u = this.m.uniforms; u.nov.value = ulaz.texture; u.star.value = this.a.texture; u.k.value = 1 / (this.n + 1); R.setRenderTarget(this.b); this.q.render(R); [this.a, this.b] = [this.b, this.a]; u.nov.value = this.a.texture; u.k.value = 1; R.setRenderTarget(izlaz); this.q.render(R) }
}
const dot = new Dotjeraj(), KADROVA = slab ? 32 : 64, halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }
komp.addPass(ao); komp.addPass(dot); komp.addPass(bp)
const sun = new THREE.DirectionalLight(new THREE.Color().setRGB(...SUN.boja), SUN.jacina); sun.target.position.set(1.6, .6, 2); sun.position.copy(sun.target.position).addScaledVector(SUN.smjer, -9); sun.castShadow = true; sun.shadow.mapSize.set(slab ? 2048 : 4096, slab ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 3.4, bottom: -3.4, near: .5, far: 18 }); sun.shadow.radius = 1.6; sun.shadow.bias = -.0004; sun.shadow.normalBias = .004; scena.add(sun, sun.target)
const SUNCE0 = sun.position.clone(), OSA1 = V3(0, 1, 0).cross(SUN.smjer).normalize(), OSA2 = SUN.smjer.clone().cross(OSA1).normalize()

// ---------- kamera i upravljanje ----------
const kon = new OrbitControls(kam, platno); Object.assign(kon, { enableDamping: true, dampingFactor: .07, enablePan: false, minDistance: 1.1, maxDistance: 6.5, minAzimuthAngle: -.95, maxAzimuthAngle: .85, minPolarAngle: .95, maxPolarAngle: 1.60, rotateSpeed: .45 })
const POG = { cijela: [V3(2.75, 1.36, 6.7), V3(2.0, 1.20, .4)], izbliza: [V3(.35, 1.34, 1.55), V3(2.0, .98, .2)], ladica: [V3(2.05, 1.62, 1.62), V3(2.55, .72, .62)] }
let let_ = null, prekini = 0
const idi = (n, trajanje = 1.5) => { const [p, c] = POG[n]; kon.minAzimuthAngle = n === 'cijela' ? -.95 : -1.3; sad = n; let_ = { f0: kam.fov, f: ugao[n], p0: kam.position.clone(), c0: kon.target.clone(), p, c, t: mirno ? 1 : 0, d: trajanje }; prekini = 0; document.querySelectorAll('[data-pogled]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pogled === n)) }
// ugao objektiva: „cijela" uvijek hvata cijelu dužinu zida, ma kakav bio ekran; izbliza i ladica ostaju prirodne
const odmak = () => { const c = getComputedStyle(platno), v = n => parseFloat(c.getPropertyValue(n)) || 0, [l, d, g, o] = ['--l', '--d', '--g', '--o'].map(v); return { x: (d - l) / 2, y: (o - g) / 2, sx: 1 - (l + d) / platno.clientWidth, sy: 1 - (g + o) / platno.clientHeight } }
let OD = { x: 0, y: 0, sx: 1, sy: 1 }
let ugao = { cijela: 38, izbliza: 38, ladica: 38 }, sad = 'cijela'
function uklopi() { const a = kam.aspect, k = new THREE.PerspectiveCamera(30, a, .05, 60), [p, c] = POG.cijela; k.position.copy(p); k.lookAt(c); k.updateMatrixWorld()
  for (k.fov = 28; k.fov < 74; k.fov += .5) { k.updateProjectionMatrix(); if ([V3(-.12, 2.6, .62), V3(4.24, 2.6, .62), V3(4.24, .1, .62)].every(t => { const q = t.project(k); return Math.abs(q.x) < .93 * OD.sx && Math.abs(q.y) < .9 * OD.sy })) break }
  ugao = { cijela: k.fov, izbliza: a < 1.2 ? 48 : 38, ladica: a < 1.2 ? 46 : 38 } }
function velicina() { OD = odmak(); const w = platno.clientWidth, h = platno.clientHeight, d = Math.min(devicePixelRatio, slab ? 1.5 : 1.75); R.setPixelRatio(d); R.setSize(w, h, false); komp.setPixelRatio(d); komp.setSize(w, h); kam.aspect = w / h; uklopi(); kam.fov = ugao[sad]; kam.setViewOffset(w, h, OD.x, OD.y, w, h); prekini = 0; kota() }
addEventListener('resize', velicina); kon.addEventListener('change', () => { prekini = 0 })

// ---------- plava linija kao mjera ----------
const sv = $('#kota'), dr = $('#rucka'), tk = $('#mjera'), pr = p => { const q = p.clone().project(kam); return [(q.x * .5 + .5) * platno.clientWidth, (-q.y * .5 + .5) * platno.clientHeight, q.z] }
const prate = []
function kota() { if (!D) return; const xL = DESNO - stanje.W, y = VRH + .07, a = pr(V3(xL, y, .62)), b = pr(V3(DESNO, y, .62)), k = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(k) * 7, ny = Math.cos(k) * 7; sv.setAttribute('d', `M${a[0]},${a[1]}L${b[0]},${b[1]}M${a[0] - nx},${a[1] - ny}L${a[0] + nx},${a[1] + ny}M${b[0] - nx},${b[1] - ny}L${b[0] + nx},${b[1] + ny}`); dr.style.transform = `translate(${a[0]}px,${a[1]}px)`; tk.style.transform = `translate(${(a[0] + b[0]) / 2}px,${(a[1] + b[1]) / 2 - 16}px) translate(-50%,-50%)`; tk.textContent = stanje.W.toFixed(2).replace('.', ',') + ' m'; dr.setAttribute('aria-valuenow', Math.round(stanje.W * 100)); dr.setAttribute('aria-valuetext', tk.textContent); prate.forEach(f => f(pr)) }
const postavi = (W, sam) => { W = Math.round(Math.min(4.2, Math.max(2.7, W)) * 20) / 20; if (Math.abs(W - stanje.W) < 1e-4) return; if (!sam) zapisi('W'); stanje.W = W; stanje.red = null; sagradi(); opis() }
const opis = () => { if (!$('#opis')) return; const ime = { ladice: 'ladice', masina: 'mašina', sudopera: 'sudopera' }; $('#opis').textContent = stanje.niz.map(e => `${ime[e.v]} ${Math.round(e.s * 100)}`).join(' · ') + ' · rerna 60 · frižider 60' + (stanje.popuna > .004 ? ` · popuna ${Math.round(stanje.popuna * 100)} cm` : '') }
let vuce = false; dr.addEventListener('pointerdown', e => { vuce = true; dr.setPointerCapture(e.pointerId); kon.enabled = false; e.preventDefault() }); dr.addEventListener('pointermove', e => { if (!vuce) return; const r = platno.getBoundingClientRect(), n = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), z = new THREE.Raycaster(); z.setFromCamera(n, kam); const p = V3(); if (z.ray.intersectPlane(new THREE.Plane(V3(0, 0, 1), -.62), p)) postavi(DESNO - p.x) })
const pusti = () => { vuce = false; kon.enabled = true }; dr.addEventListener('pointerup', pusti); dr.addEventListener('pointercancel', pusti); dr.addEventListener('keydown', e => { const k = { ArrowLeft: .05, ArrowRight: -.05, ArrowUp: .05, ArrowDown: -.05 }[e.key]; if (k) { e.preventDefault(); postavi(stanje.W + k) } })

// ---------- ladice ----------
const otvori = (l, da) => { l.userData.cilj = (da ?? !l.userData.cilj) ? 1 : 0; l.userData.od = l.userData.t; l.userData.v = 0; prekini = 0 }
let dolje = null; platno.addEventListener('pointerdown', e => { dolje = [e.clientX, e.clientY]; let_ = null }); platno.addEventListener('pointerup', e => { if (!dolje || Math.hypot(e.clientX - dolje[0], e.clientY - dolje[1]) > 7) return; const l = pogodi(e); if (l) otvori(l); const m = zadnji?.material; document.dispatchEvent(new CustomEvent('dodir', { detail: m === frontMat() ? 'front' : m === ploca() ? 'ploca' : null })); let el = null; if (tack && tack.y > .09 && tack.y < .92 && tack.z > .5 && tack.z < 1.1) { let x = DESNO - stanje.W + stanje.popuna; stanje.niz.forEach((q, i) => { if (tack.x >= x && tack.x < x + q.s) el = i; x += q.s }) } document.dispatchEvent(new CustomEvent('element', { detail: el })) })
let zadnji = null, tack = null
const pogodi = e => { const r = platno.getBoundingClientRect(), z = new THREE.Raycaster(); z.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), kam); const h = z.intersectObject(kuh, true)[0]; zadnji = h?.object; tack = h?.point; return zadnji?.userData.ladica }
if (!slab) platno.addEventListener('pointermove', e => { if (!e.buttons && kuh) platno.style.cursor = pogodi(e) ? 'pointer' : 'grab' })

// ---------- šetnja iz visine očiju ----------
let hod = null; const tipke = new Set(), SM = { ArrowUp: 'n', w: 'n', ArrowDown: 'z', s: 'z', ArrowLeft: 'l', a: 'l', ArrowRight: 'd', d: 'd' }
const setnja = da => { if (da) { let_ = null; kon.enabled = false; hod = { x: 1.0, z: 4.9, u: .12, v: -.10 }; sad = 'setnja'; ugao.setnja = kam.aspect < 1 ? 70 : 56; kam.fov = ugao.setnja; kam.updateProjectionMatrix() } else if (hod) { hod = null; tipke.clear(); kon.enabled = true; idi('cijela') } document.body.classList.toggle('hoda', !!hod); prekini = 0 }
const slobodno = (x, z) => x > -1.0 && x < 3.92 && z > .92 && z < 6.9 && !(stanje.ostrvo && x > .27 && x < 3.33 && z > 1.47 && z < 2.98)
addEventListener('keydown', e => { if (!hod || e.target.matches?.('input,select,textarea')) return; const k = SM[e.key]; if (k) { tipke.add(k); e.preventDefault() } if (e.key === 'Escape') setnja(false) }); addEventListener('keyup', e => tipke.delete(SM[e.key])); addEventListener('blur', () => tipke.clear())
let gl = null; platno.addEventListener('pointerdown', e => { if (hod) gl = [e.clientX, e.clientY] }); addEventListener('pointerup', () => { gl = null }); platno.addEventListener('pointermove', e => { if (!hod || !gl) return; hod.u -= (e.clientX - gl[0]) * .0042; hod.v = Math.min(.5, Math.max(-.7, hod.v + (e.clientY - gl[1]) * .003)); gl = [e.clientX, e.clientY]; prekini = 0 })
const hodaj = dt => { if (tipke.size) { const f = (tipke.has('n') ? 1 : 0) - (tipke.has('z') ? 1 : 0), b = (tipke.has('d') ? 1 : 0) - (tipke.has('l') ? 1 : 0), k = 1.25 * dt, dx = (Math.sin(hod.u) * f + Math.cos(hod.u) * b) * k, dz = (-Math.cos(hod.u) * f + Math.sin(hod.u) * b) * k; if (slobodno(hod.x + dx, hod.z)) hod.x += dx; if (slobodno(hod.x, hod.z + dz)) hod.z += dz; prekini = 0 } kam.position.set(hod.x, 1.62, hod.z); kon.target.set(hod.x + Math.sin(hod.u) * Math.cos(hod.v) * 1.4, 1.62 + Math.sin(hod.v) * 1.4, hod.z - Math.cos(hod.u) * Math.cos(hod.v) * 1.4); kam.lookAt(kon.target) }

// ---------- dan u kuhinji ----------
const dan = v => { v = Math.min(1, Math.max(0, v)); const k = v < .5 ? 0 : (v - .5) * 2; U.noc.value = v * v * (3 - 2 * v); const j = Math.max(0, 1 - v / .62); sun.intensity = SUN.jacina * j; sun.color.setRGB(SUN.boja[0], SUN.boja[1] - .22 * v, SUN.boja[2] - .38 * v); MAT.led.emissiveIntensity = stanje.led ? U.noc.value * 9 : 0; document.body.classList.toggle('uvece', v > .55); prekini = 0 }

// ---------- vrati i ponovi ----------
const KLJ = ['boja', 'ploca', 'obloga', 'rucka', 'slavina', 'zid', 'pod', 'led', 'ostrvo', 'W', 'red'], snimak = () => JSON.stringify(Object.fromEntries(KLJ.map(k => [k, stanje[k]]))), nazad = [], napred = []; let vrsta = '', kadZ = 0
function zapisi(v) { const t = performance.now(); if (v === 'W' && vrsta === 'W' && t - kadZ < 900) { kadZ = t; return } vrsta = v; kadZ = t; nazad.push(snimak()); if (nazad.length > 60) nazad.shift(); napred.length = 0; dugmad() }
const dugmad = () => { document.querySelectorAll('[data-vrati]').forEach(b => { b.disabled = !nazad.length }); document.querySelectorAll('[data-ponovi]').forEach(b => { b.disabled = !napred.length }) }
const oznaci = () => { for (const a of ['boja', 'ploca', 'obloga', 'rucka', 'slavina', 'zid', 'pod']) document.querySelectorAll(`[data-${a}]`).forEach(e => e.setAttribute('aria-checked', e.dataset[a] === stanje[a])); for (const a of ['ostrvo', 'led']) document.querySelectorAll(`[data-${a}]`).forEach(e => e.setAttribute('aria-checked', e.dataset[a] === (stanje[a] ? '1' : '0'))) }
const primijeni = (o, tiho) => { if (!tiho) zapisi('x'); Object.assign(stanje, o); sagradi(); oznaci(); opis() }
const korak = (iz, u) => { if (!iz.length) return; u.push(snimak()); vrsta = ''; primijeni(JSON.parse(iz.pop()), true); dugmad() }

// ---------- mirna slika bilo koje kuhinje, za stranice bez 3D prikaza ----------
function slikaj({ k, noc = 0, pogled = 'cijela', w = 1280, h = 720, n = 20, prazno = false, kvalitet = .88, tip = 'image/jpeg', kamera } = {}) {
  const st = snimak(), v0 = U.noc.value, n0 = danV; if (k) { Object.assign(stanje, { red: null }, k); sagradi() } dan(noc); kuh.visible = !prazno
  const l = pogled === 'ladica' ? ladice.filter(l => l.userData.puna).slice(-1)[0] : null; if (l) { l.position.z = .44; l.userData.u.visible = true }
  R.setPixelRatio(1); R.setSize(w, h, false); komp.setPixelRatio(1); komp.setSize(w, h); OD = { x: 0, y: 0, sx: 1, sy: 1 }; kam.aspect = w / h; uklopi(); const [p, c] = kamera ? [V3(...kamera[0]), V3(...kamera[1])] : POG[pogled]; kam.position.copy(p); kam.fov = kamera ? kamera[2] : ugao[pogled]; kam.lookAt(c); kam.updateMatrixWorld()
  for (let i = 0; i < n; i++) { dot.n = i; kam.setViewOffset(w, h, i ? (halton(i, 2) - .5) * 1.1 : 0, i ? (halton(i, 3) - .5) * 1.1 : 0, w, h); const a = halton(i + 1, 5) * 6.2832, d = i ? Math.sqrt(halton(i, 7)) * .058 : 0; sun.position.copy(SUNCE0).addScaledVector(OSA1, Math.cos(a) * d).addScaledVector(OSA2, Math.sin(a) * d); komp.render(.016) }
  { const f = t => { const q = t.project(kam); return [q.x * .5 + .5, -q.y * .5 + .5] }, y = VRH + .07; kam.setViewOffset(w, h, 0, 0, w, h); window.__t.kotaSlike = [f(V3(DESNO - stanje.W, y, .62)), f(V3(DESNO, y, .62)), f(V3(DESNO + .06, 0, .62)), f(V3(DESNO + .06, VRH, .62))] }
  const u = platno.toDataURL(tip, kvalitet); kuh.visible = true; if (l) { l.position.z = l.userData.t * .44; l.userData.u.visible = l.userData.t > .002 } if (k) { Object.assign(stanje, JSON.parse(st)); sagradi() } dan(n0); velicina(); if (!document.body.dataset.samoSlike) { kam.position.copy(POG[sad]?.[0] || POG.cijela[0]) } return u
}
let danV = 0; const danPostavi = v => { danV = v; dan(v) }

const sat = new THREE.Timer(); let kadar = 0, zbir = 0, n = 0
function petlja() {
  requestAnimationFrame(petlja); const dt = Math.min(.05, (sat.update(), sat.getDelta())); let zivo = false
  if (let_) { let_.t = Math.min(1, let_.t + dt / let_.d); const e = 1 - (1 - let_.t) ** 4; kam.position.lerpVectors(let_.p0, let_.p, e); kon.target.lerpVectors(let_.c0, let_.c, e); kam.fov = let_.f0 + (let_.f - let_.f0) * e; kam.updateProjectionMatrix(); if (let_.t >= 1) let_ = null; zivo = true }
  for (const l of ladice) { const u = l.userData; if (u.t !== u.cilj) { const T = mirno ? .01 : u.cilj ? .62 : .78; u.v = Math.min(1, u.v + dt / T); const z = u.cilj ? 1 - (1 - u.v) ** 3 : /* meko zatvaranje: brzo do pred kraj, pa polako */ u.v < .5 ? .86 * (1 - (1 - u.v / .5) ** 1.5) : .86 + .14 * (1 - (1 - (u.v - .5) / .5) ** 3); u.t = u.od + (u.cilj - u.od) * z; if (u.v >= 1) u.t = u.cilj; l.position.z = u.t * .44; u.u.visible = u.t > .002; zivo = true } }
  if (hod) hodaj(dt); else kon.update(); if (zivo) prekini = 0
  if (prekini < KADROVA) { const t0 = performance.now(), i = prekini++, w = platno.clientWidth, h = platno.clientHeight; dot.n = i
    if (i) { kam.setViewOffset(w, h, OD.x + (halton(i, 2) - .5) * 1.1, OD.y + (halton(i, 3) - .5) * 1.1, w, h); const a = halton(i, 5) * 6.2832, d = Math.sqrt(halton(i, 7)) * .058; sun.position.copy(SUNCE0).addScaledVector(OSA1, Math.cos(a) * d).addScaledVector(OSA2, Math.sin(a) * d) } else { kam.setViewOffset(w, h, OD.x, OD.y, w, h); sun.position.copy(SUNCE0); kota() }
    bp.uniforms.vr.value = 0; komp.render(dt); kadar++; zbir += dt; if (++n === 60) { window.__fps = Math.round(60 / zbir); n = zbir = 0 } window.__cpu = performance.now() - t0 }
}

// ---------- početak ----------
const nap = t => { $('#stanje').textContent = t }
;(async () => {
  const d = 'uzivo/'; nap('Pripremam svjetlo'); const [pano, amb, orah, kamen, tab, envT, a, b, c, e, f, pod] = await Promise.all([utex(d + (slab ? 'soba-m.webp' : 'soba.webp')), utex(d + 'soba-amb.webp'), utex(d + 'orah.webp', true, true), utex(d + 'kamen.webp', true, true), utex(d + 'boje.png'), upolu(d + 'okolina.bin', 512, 256), upolu(d + 'sv-front.bin', 86, 50), upolu(d + 'sv-gore.bin', 86, 50), upolu(d + 'sv-zid.bin', 86, 50), upolu(d + 'sv-ploca.bin', 86, 56), upolu(d + 'sv-pod.bin', 86, 112), utex(d + 'pod.webp', true, true)])
  pano.wrapS = amb.wrapS = THREE.RepeatWrapping; tab.generateMipmaps = false; tab.minFilter = tab.magFilter = THREE.LinearFilter; envT.mapping = THREE.EquirectangularReflectionMapping
  const pm = new THREE.PMREMGenerator(R), env = pm.fromEquirectangular(envT).texture; D = { pano, amb, orah, kamen, env, pod }; pod.wrapS = pod.wrapT = THREE.RepeatWrapping; bp.uniforms.tab.value = tab; U.mFront.value = a; U.mGore.value = b; U.mZid.value = c; U.mPloca.value = e; U.mPod.value = f
  materijali(); napraviSobu()
  { const q = new URLSearchParams(location.search), ima = { boja: BOJE, ploca: PLOCE, obloga: { ...PLOCE, plocice: 1 }, rucka: { zlijeb: 1, crna: 1, mesing: 1 }, slavina: { bronza: 1, crna: 1, celik: 1 }, zid: ZIDOVI, pod: PODOVI }, w = +q.get('zid')
    for (const [a, kl] of [['boja'], ['ploca'], ['obloga'], ['rucka'], ['slavina'], ['zid', 'boja_zida'], ['pod']]) { const v = q.get(kl || a); if (v && Object.hasOwn(ima[a], v)) stanje[a] = v } if (!q.get('obloga') && stanje.ploca === 'tamni') stanje.obloga = 'tamni'
    if (q.get('ostrvo') === '0') stanje.ostrvo = false; if (q.get('led') === '0') stanje.led = false; if (w >= 270 && w <= 420) stanje.W = Math.round(w / 5) * .05
    const V = { l: 'ladice', m: 'masina', s: 'sudopera', v: 'vrata' }, r = (q.get('red') || '').match(/[lmsv]\d\d/g); if (r) stanje.red = r.map(t => ({ v: V[t[0]], s: +t.slice(1) / 100 })) }
  sagradi(); oznaci(); dugmad(); opis(); velicina(); const [p, t] = POG.cijela; kam.position.copy(p); kon.target.copy(t); kon.update(); if (!document.body.dataset.samoSlike) petlja(); nap('')
  document.querySelectorAll('[data-pogled]').forEach(b => b.onclick = () => { if (hod) setnja(false); idi(b.dataset.pogled); if (b.dataset.pogled === 'ladica') setTimeout(() => ladice.filter(l => l.userData.puna).slice(-1).forEach(l => otvori(l, true)), mirno ? 0 : 900) })
  for (const a of ['boja', 'ploca', 'obloga', 'rucka', 'slavina', 'zid', 'pod']) document.querySelectorAll(`[data-${a}]`).forEach(b => b.addEventListener('click', () => { if (stanje[a] !== b.dataset[a]) primijeni({ [a]: b.dataset[a] }) }))
  for (const a of ['ostrvo', 'led']) document.querySelectorAll(`[data-${a}]`).forEach(b => b.addEventListener('click', () => { const v = b.dataset[a] === '1'; if (stanje[a] !== v) primijeni({ [a]: v }) }))
  document.querySelectorAll('[data-vrati]').forEach(b => b.addEventListener('click', () => korak(nazad, napred))); document.querySelectorAll('[data-ponovi]').forEach(b => b.addEventListener('click', () => korak(napred, nazad)))
  window.__t = { primijeni, slikaj, setnja, tipke, dan: danPostavi, prati: f => { prate.push(f); kota() }, V3, kam, sagradi, kon, idi, stanje, postavi, ladice, otvori, ao, prikazi: () => { prekini = 0 } }; document.body.classList.add('spremno'); document.dispatchEvent(new Event('spremno3d'))
})().catch(e => { console.error(e); nap('3D se ne može prikazati na ovom uređaju. Pogledajte slike kuhinje.'); document.dispatchEvent(new Event('bez3d')) })
