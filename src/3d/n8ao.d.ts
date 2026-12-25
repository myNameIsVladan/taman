declare module 'n8ao' {
  import type { Camera, Color, Scene, WebGLRenderTarget } from 'three'
  import { Pass } from 'three/examples/jsm/postprocessing/Pass.js'
  export class N8AOPass extends Pass {
    constructor(scene: Scene, camera: Camera, width?: number, height?: number)
    configuration: {
      aoRadius: number
      distanceFalloff: number
      intensity: number
      gammaCorrection: boolean
      halfRes: boolean
      depthAwareUpsampling: boolean
      color: Color
    }
    beautyRenderTarget: WebGLRenderTarget
    setQualityMode(m: 'Performance' | 'Low' | 'Medium' | 'High' | 'Ultra'): void
  }
}
