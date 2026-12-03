// 镜头调色：相当于冲印时的配光，整格画面一起调，用一个颜色矩阵（见 types.ts 的 Grade）。
import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useFBO } from '@react-three/drei'
import { HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector4 } from 'three'
import type { Grade } from './types'

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`
const fragmentShader = /* glsl */ `
precision highp float;
uniform sampler2D tScene;
uniform vec4 uR;
uniform vec4 uG;
uniform vec4 uB;
varying vec2 vUv;
vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
void main() {
  vec4 c = vec4(toSRGB(texture2D(tScene, vUv).rgb), 1.0);
  gl_FragColor = vec4(clamp(vec3(dot(uR, c), dot(uG, c), dot(uB, c)), 0.0, 1.0), 1.0);
}
`

export function GradePass({ grade }: { grade: Grade }) {
  const { scene, camera, invalidate } = useThree()
  const fbo = useFBO({ type: HalfFloatType })
  const quad = useMemo(() => {
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: null },
        uR: { value: new Vector4(1, 0, 0, 0) },
        uG: { value: new Vector4(0, 1, 0, 0) },
        uB: { value: new Vector4(0, 0, 1, 0) },
      },
    })
    const s = new Scene()
    s.add(new Mesh(new PlaneGeometry(2, 2), material))
    return { scene: s, camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1), material }
  }, [])
  useEffect(
    () => () => {
      quad.material.dispose()
      requestAnimationFrame(() => invalidate())
    },
    [quad, invalidate],
  )
  useEffect(() => invalidate(), [grade, invalidate])
  useFrame(({ gl }) => {
    const u = quad.material.uniforms
    u.tScene.value = fbo.texture
    const m = grade.matrix
    u.uR.value.set(m[0], m[1], m[2], m[3])
    u.uG.value.set(m[4], m[5], m[6], m[7])
    u.uB.value.set(m[8], m[9], m[10], m[11])
    gl.setRenderTarget(fbo)
    gl.clear()
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    gl.render(quad.scene, quad.camera)
  }, 1)
  return null
}
