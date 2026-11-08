// 老电影效果：先把场景画进离屏缓冲，再用一个全屏着色器加调色、颗粒、闪烁、片门抖动、暗角、划痕尘点和柔化。
// 只作用在镜头画面上。所有随机量都以帧为种子，同一帧每次重绘结果相同，换帧才变，和胶片一格一格的颗粒一样。
import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useFBO } from '@react-three/drei'
import { HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2 } from 'three'
import { useStudio } from '../store'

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
uniform vec2 uRes;
uniform float uSeed;
uniform float uGrade;
uniform float uGrain;
uniform float uFlicker;
uniform float uWeave;
uniform float uVignette;
uniform float uDust;
uniform float uSoften;
varying vec2 vUv;

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 sampleScene(vec2 uv) { return toSRGB(texture2D(tScene, uv).rgb); }

void main() {
  float s = uSeed;

  // 片门抖动：每帧整幅画面随机错开一点，同时略放大，避免边缘露底
  vec2 jitter = (vec2(hash11(s * 1.7), hash11(s * 2.3 + 5.0)) - 0.5) * vec2(0.004, 0.006) * uWeave;
  vec2 uv = (vUv - 0.5) * (1.0 - 0.012 * uWeave) + 0.5 + jitter;

  // 柔化：小半径模糊，压掉过于锐利的数字边缘
  vec2 px = uSoften * 1.4 / uRes;
  vec3 c = sampleScene(uv) * 0.4;
  c += sampleScene(uv + vec2(px.x, 0.0)) * 0.15;
  c += sampleScene(uv - vec2(px.x, 0.0)) * 0.15;
  c += sampleScene(uv + vec2(0.0, px.y)) * 0.15;
  c += sampleScene(uv - vec2(0.0, px.y)) * 0.15;

  // 调色：降饱和、偏暖、压低对比、黑位抬起
  float luma = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, vec3(luma), 0.35 * uGrade);
  c *= mix(vec3(1.0), vec3(1.06, 0.99, 0.86), uGrade);
  c = mix(c, (c - 0.5) * 0.88 + 0.5, uGrade);
  c = mix(c, c * 0.92 + 0.06, uGrade);

  // 闪烁：每帧整体亮度轻微起伏
  c *= 1.0 + (hash11(s * 3.1 + 11.0) - 0.5) * 0.10 * uFlicker;

  // 颗粒：每帧不同的细噪点，暗部更明显
  vec2 cell = floor(vUv * uRes / 1.5);
  float n = hash21(cell + s * 17.0) - 0.5;
  c += n * 0.16 * uGrain * (1.1 - luma * 0.6);

  // 划痕：偶尔出现一两道竖向细线，位置每帧跳动
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float on = step(1.0 - 0.35 * uDust, hash11(s * 5.3 + fi * 7.0));
    float x = hash11(s * 9.1 + fi * 13.0);
    float w = 0.6 / uRes.x;
    float line = 1.0 - smoothstep(0.0, w, abs(vUv.x - x));
    c = mix(c, c * 0.55 + 0.35, line * on * 0.6);
  }

  // 尘点：低概率的小黑点或亮点，每帧换位置
  vec2 grid = floor(vUv * vec2(90.0, 50.0));
  float h = hash21(grid + s * 31.0);
  if (h > 1.0 - 0.004 * uDust) {
    vec2 center = (grid + vec2(hash21(grid + 1.0), hash21(grid + 2.0))) / vec2(90.0, 50.0);
    float r = (0.6 + 1.6 * hash21(grid + 3.0)) / uRes.y;
    float d = length((vUv - center) * vec2(uRes.x / uRes.y, 1.0));
    float dot_ = 1.0 - smoothstep(r * 0.5, r, d);
    vec3 tone = hash21(grid + 4.0) > 0.3 ? vec3(0.08, 0.06, 0.05) : vec3(0.95, 0.92, 0.85);
    c = mix(c, tone, dot_ * 0.8);
  }

  // 暗角
  vec2 q = vUv - 0.5;
  float v = smoothstep(0.85, 0.25, length(q * vec2(1.0, 0.85)));
  c *= mix(1.0, v, 0.75 * uVignette);

  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`

export function FilmPass() {
  const { scene, camera, size, viewport, invalidate } = useThree()
  const fbo = useFBO({ type: HalfFloatType })
  const film = useStudio((s) => s.film)
  const ticks = useStudio((s) => s.ticks)

  const quad = useMemo(() => {
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: null },
        uRes: { value: new Vector2(1, 1) },
        uSeed: { value: 0 },
        uGrade: { value: 0 },
        uGrain: { value: 0 },
        uFlicker: { value: 0 },
        uWeave: { value: 0 },
        uVignette: { value: 0 },
        uDust: { value: 0 },
        uSoften: { value: 0 },
      },
    })
    const s = new Scene()
    s.add(new Mesh(new PlaneGeometry(2, 2), material))
    return { scene: s, camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1), material }
  }, [])

  useEffect(
    () => () => {
      quad.material.dispose()
      // 关掉效果后让默认渲染马上补画一帧
      requestAnimationFrame(() => invalidate())
    },
    [quad, invalidate],
  )
  // 设置或帧变化时重绘
  useEffect(() => invalidate(), [film, ticks, invalidate])

  useFrame(({ gl }) => {
    const u = quad.material.uniforms
    u.tScene.value = fbo.texture
    u.uRes.value.set(size.width * viewport.dpr, size.height * viewport.dpr)
    u.uSeed.value = (ticks % 997) + 1
    u.uGrade.value = film.grade
    u.uGrain.value = film.grain
    u.uFlicker.value = film.flicker
    u.uWeave.value = film.weave
    u.uVignette.value = film.vignette
    u.uDust.value = film.dust
    u.uSoften.value = film.soften
    gl.setRenderTarget(fbo)
    gl.clear()
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    gl.render(quad.scene, quad.camera)
  }, 1)

  return null
}
