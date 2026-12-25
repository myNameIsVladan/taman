// Izlaz slike: meko zaklanjanje, prosjek pomjerenih kadrova dok slika stoji, i ista tabela boja kao za rendere.
import { N8AOPass } from 'n8ao'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'

const PUN = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }'
const BOJE = {
  uniforms: {
    tDiffuse: { value: null },
    tab: { value: null as THREE.Texture | null },
    izl: { value: new THREE.Vector3(1, 1, 1) },
  },
  vertexShader: PUN,
  fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse, tab; uniform vec3 izl;
    vec3 t(vec3 c){ c=clamp(c,0.,1.)*31.; float b=floor(c.b); vec2 u=vec2((c.r+.5)/1024.,(c.g+.5)/32.); return mix(texture2D(tab,u+vec2(b/32.,0.)).rgb, texture2D(tab,u+vec2(min(b+1.,31.)/32.,0.)).rgb, c.b-b); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c=max(texture2D(tDiffuse,v).rgb*izl,vec3(1e-6)); vec3 o=t((log2(c/.18)+8.)/14.); o+=(h(gl_FragCoord.xy)-.5)*.012; gl_FragColor=vec4(o,1.); }`,
}

/** Svaki novi kadar je pomjeren za djelić piksela i djelić sunca; prosjek daje glatke ivice i meke sjenke. */
class Prosjek extends Pass {
  n = 0
  #a = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })
  #b = this.#a.clone()
  #m = new THREE.ShaderMaterial({
    uniforms: {
      nov: { value: null as THREE.Texture | null },
      star: { value: null as THREE.Texture | null },
      k: { value: 1 },
    },
    vertexShader: PUN,
    fragmentShader:
      'varying vec2 v; uniform sampler2D nov, star; uniform float k; void main(){ vec3 n=min(texture2D(nov,v).rgb,vec3(24.)); gl_FragColor=vec4(k>.999?n:mix(texture2D(star,v).rgb,n,k),1.); }',
    depthTest: false,
    depthWrite: false,
  })
  #q = new FullScreenQuad(this.#m)
  override setSize(w: number, h: number) {
    this.#a.setSize(w, h)
    this.#b.setSize(w, h)
  }
  override render(R: THREE.WebGLRenderer, izlaz: THREE.WebGLRenderTarget, ulaz: THREE.WebGLRenderTarget) {
    const u = this.#m.uniforms as {
      nov: { value: THREE.Texture }
      star: { value: THREE.Texture }
      k: { value: number }
    }
    u.nov.value = ulaz.texture
    u.star.value = this.#a.texture
    u.k.value = 1 / (this.n + 1)
    R.setRenderTarget(this.#b)
    this.#q.render(R)
    ;[this.#a, this.#b] = [this.#b, this.#a]
    u.nov.value = this.#a.texture
    u.k.value = 1
    R.setRenderTarget(izlaz)
    this.#q.render(R)
  }
  override dispose() {
    this.#a.dispose()
    this.#b.dispose()
    this.#m.dispose()
    this.#q.dispose()
  }
}
export const halton = (i: number, b: number) => {
  let f = 1
  let r = 0
  let n = i
  while (n > 0) {
    f /= b
    r += f * (n % b)
    n = Math.floor(n / b)
  }
  return r
}

export function napraviIzlaz(
  R: THREE.WebGLRenderer,
  scena: THREE.Scene,
  kam: THREE.Camera,
  tabela: THREE.Texture,
  slab: boolean,
) {
  const komp = new EffectComposer(
    R,
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: slab ? 2 : 4 }),
  )
  const ao = new N8AOPass(scena, kam, 4, 4)
  Object.assign(ao.configuration, {
    aoRadius: 0.55,
    distanceFalloff: 0.6,
    intensity: 2.4,
    gammaCorrection: false,
    halfRes: slab,
    depthAwareUpsampling: true,
    color: new THREE.Color(0, 0, 0),
  })
  ao.setQualityMode(slab ? 'Performance' : 'Medium')
  ao.beautyRenderTarget.samples = slab ? 2 : 4
  const prosjek = new Prosjek()
  const boje = new ShaderPass(BOJE)
  ;(boje.uniforms.tab as { value: THREE.Texture }).value = tabela
  boje.renderToScreen = true
  komp.addPass(ao)
  komp.addPass(prosjek)
  komp.addPass(boje)
  return { komp, prosjek, ao, izlaganje: boje.uniforms.izl as { value: THREE.Vector3 } }
}
