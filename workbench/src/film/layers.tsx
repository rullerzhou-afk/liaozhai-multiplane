// 把分层镜头的每一层画成三维场景里的一张纸片。镜头画面和拆解视图共用这些组件。
import { useLayoutEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, FrontSide, MeshBasicMaterial, MultiplyBlending, NoColorSpace,
  ShaderMaterial, ShapeUtils, SRGBColorSpace, Texture, Vector2,
} from 'three'
import type { Vec3 } from '../scene/types'
import { useImages } from './images'
import { FILM_FPS, type CloudLayer, type FilmLayer, type FilmShot, type LightLayer, type SequenceLayer, type ShadeLayer, type ShapeLayer } from './types'

/** 拆解视图放大层距时，每层的摆放；镜头画面里 factor = 1，原样摆放 */
export interface Spread {
  factor: number
  /** 按这个机位缩放，放大层距后在它看来各层仍然大致对位 */
  ref: Vec3
}

function placement(layer: FilmLayer, t: number, spread?: Spread) {
  const pose = layer.motion?.(t) ?? {}
  let x = layer.x + (pose.dx ?? 0)
  let y = layer.y + (pose.dy ?? 0)
  let z = layer.z + (pose.dz ?? 0)
  let w = layer.width * (pose.scale ?? 1)
  let h = layer.height * (pose.scale ?? 1)
  let px = layer.pivot?.x ?? x
  let pz = layer.pivot?.z ?? z
  if (spread && spread.factor !== 1) {
    const z2 = z * spread.factor
    const s = (spread.ref.z - z2) / (spread.ref.z - z)
    x = spread.ref.x + (x - spread.ref.x) * s
    y = spread.ref.y + (y - spread.ref.y) * s
    px = spread.ref.x + (px - spread.ref.x) * s
    pz *= spread.factor
    w *= s
    h *= s
    z = z2
  }
  const rad = Math.PI / 180
  return {
    x, y, z, w, h, px, pz,
    rot: (pose.rot ?? 0) * rad,
    yaw: (pose.yaw ?? 0) * rad,
    yaw0: (layer.yaw0 ?? 0) * rad,
    opacity: pose.opacity ?? 1,
  }
}
type Placement = ReturnType<typeof placement>
/** 画片四个角在世界坐标里的位置（先在画面内转 rot，再绕竖直轴转 yaw0，摆到位置，最后绕转轴转 yaw） */
export function cardCorners(p: Placement): [number, number, number][] {
  const ry = (a: number, v: [number, number, number]): [number, number, number] => [
    v[0] * Math.cos(a) + v[2] * Math.sin(a),
    v[1],
    -v[0] * Math.sin(a) + v[2] * Math.cos(a),
  ]
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sy]) => {
    const lx = (sx * p.w) / 2
    const ly = (sy * p.h) / 2
    const v = ry(p.yaw0, [lx * Math.cos(p.rot) - ly * Math.sin(p.rot), lx * Math.sin(p.rot) + ly * Math.cos(p.rot), 0])
    const r = ry(p.yaw, [p.x + v[0] - p.px, p.y + v[1], p.z + v[2] - p.pz])
    return [p.px + r[0], r[1], p.pz + r[2]]
  })
}

const toSRGB = (t: Texture | Texture[]) => {
  for (const tex of Array.isArray(t) ? t : [t]) tex.colorSpace = SRGBColorSpace
}

/** useTexture uploads into the enclosing Canvas. Use the same cache key as the visible card. */
export function WarmPainting({ url }: { url: string }) {
  useTexture(url, toSRGB)
  return null
}

interface Props {
  layer: FilmLayer
  t: number
  order: number
  spread?: Spread
  /** 拆解视图里背面也画出来 */
  doubleSided?: boolean
}

function Card({ p, order, material, children }: { p: Placement; order: number; material?: ShaderMaterial; children?: React.ReactNode }) {
  return (
    <group position={[p.px, 0, p.pz]} rotation={[0, p.yaw, 0]}>
      <mesh position={[p.x - p.px, p.y, p.z - p.pz]} rotation={[0, p.yaw0, p.rot]} renderOrder={order} material={material}>
        <planeGeometry args={[p.w, p.h]} />
        {children}
      </mesh>
    </group>
  )
}
const sideOf = (layer: FilmLayer, doubleSided?: boolean) => (doubleSided || layer.twoSided ? DoubleSide : FrontSide)

function useInvalidateOn(dep: unknown) {
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => invalidate(), [dep, invalidate])
}

function PlateCard({ layer, t, order, spread, doubleSided }: Props & { layer: { url: string } & FilmLayer }) {
  const map = useTexture(layer.url, toSRGB)
  const p = placement(layer, t, spread)
  useInvalidateOn(map)
  return (
    <Card p={p} order={order}>
      <meshBasicMaterial
        map={map}
        transparent
        opacity={p.opacity}
        depthWrite={false}
        toneMapped={false}
        side={sideOf(layer, doubleSided)}
      />
    </Card>
  )
}

function SequenceCard({ layer, t, order, spread, doubleSided }: Props & { layer: SequenceLayer }) {
  const images = useImages(layer.frames)
  const first = images[0]
  const tex = useMemo(() => {
    // Adjacent shots may share a layer ID but use different image dimensions.
    // WebGL allocates immutable storage for each frame sequence.
    const x = new Texture(first)
    x.colorSpace = SRGBColorSpace
    return x
  }, [first])
  useLayoutEffect(() => () => tex.dispose(), [tex])
  const invalidate = useThree((s) => s.invalidate)
  const idx = Math.min(images.length - 1, Math.max(0, Math.floor((t - layer.start) * layer.fps + 1e-6)))
  const image = images[idx]
  useLayoutEffect(() => {
    tex.image = image
    tex.needsUpdate = true
    invalidate()
  }, [tex, image, invalidate])
  const p = placement(layer, t, spread)
  return (
    <Card p={p} order={order}>
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={p.opacity}
        depthWrite={false}
        toneMapped={false}
        side={sideOf(layer, doubleSided)}
      />
    </Card>
  )
}

const cloudVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
// 位移扭曲：云纹顺着几条不同波长的正弦慢慢流动，云的外形不变。波长按画的像素算。
const cloudFragment = /* glsl */ `
uniform sampler2D map;
uniform vec2 uPx;
uniform float uAmp;
uniform float uPhase;
uniform float uOpacity;
varying vec2 vUv;
const float TAU = 6.28318530718;
void main() {
  float ux = vUv.x * uPx.x;
  float uy = (1.0 - vUv.y) * uPx.y;
  float ph = uPhase;
  float dx = uAmp * (sin(TAU * uy / 520.0 - ph) + 0.5 * sin(TAU * uy / 230.0 + TAU * ux / 900.0 - 2.0 * ph));
  float dy = uAmp * 0.8 * (sin(TAU * ux / 640.0 - ph + 1.3) + 0.5 * sin(TAU * ux / 280.0 + TAU * uy / 700.0 - 2.0 * ph));
  vec2 s = clamp(vec2((ux + dx) / uPx.x, 1.0 - (uy + dy) / uPx.y), vec2(0.0), vec2(1.0));
  vec4 c = texture2D(map, s);
  gl_FragColor = vec4(c.rgb, c.a * uOpacity);
  #include <colorspace_fragment>
}
`

function CloudCard({ layer, t, order, spread, doubleSided }: Props & { layer: CloudLayer }) {
  const map = useTexture(layer.url, toSRGB)
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          map: { value: null },
          uPx: { value: layer.pixels },
          uAmp: { value: layer.amplitude },
          uPhase: { value: 0 },
          uOpacity: { value: 1 },
        },
        vertexShader: cloudVertex,
        fragmentShader: cloudFragment,
        transparent: true,
        depthWrite: false,
      }),
    [layer.pixels, layer.amplitude],
  )
  const p = placement(layer, t, spread)
  // 和合成脚本一样按 24 格取相位，同一格每次画出来都一样
  const frame = Math.round(t * FILM_FPS)
  material.uniforms.map.value = map
  material.uniforms.uPhase.value = (2 * Math.PI * frame) / (layer.period * FILM_FPS)
  material.uniforms.uOpacity.value = p.opacity
  material.side = sideOf(layer, doubleSided)
  useInvalidateOn(frame)
  useInvalidateOn(map)
  return <Card p={p} order={order} material={material} />
}

const shadeFragment = /* glsl */ `
uniform vec2 uCenter;
uniform float uRadius;
uniform float uSoft;
uniform float uAspect;
uniform vec3 uLit;
uniform vec3 uDark;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  vec2 d = (vUv - uCenter) * vec2(uAspect, 1.0);
  float r = length(d * vec2(1.0, 1.12));
  float k = smoothstep(uRadius - uSoft * 0.5, uRadius + uSoft * 0.5, r);
  // 不透明度小于 1 时往白色（乘上去不变）退，遮片慢慢撤掉；等于 1 时走原来的算式，已有镜头逐格不变
  vec3 c = mix(uLit, uDark, k);
  gl_FragColor = vec4(uOpacity >= 1.0 ? c : mix(vec3(1.0), c, uOpacity), 1.0);
}
`

function ShadeCard({ layer, t, order, spread, doubleSided }: Props & { layer: ShadeLayer }) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uCenter: { value: [0.5, 0.5] },
          uRadius: { value: 0.4 },
          uSoft: { value: 0.2 },
          uAspect: { value: 1 },
          // 直接按屏幕上的颜色值相乘，不做色彩空间换算
          uLit: { value: new Color(layer.lit).convertLinearToSRGB().toArray() },
          uDark: { value: new Color(layer.dark).convertLinearToSRGB().toArray() },
          uOpacity: { value: 1 },
        },
        vertexShader: cloudVertex,
        fragmentShader: shadeFragment,
        transparent: true,
        premultipliedAlpha: true,
        blending: MultiplyBlending,
        depthWrite: false,
      }),
    [layer.lit, layer.dark],
  )
  const p = placement(layer, t, spread)
  const u = material.uniforms
  u.uCenter.value = layer.center(t)
  u.uRadius.value = layer.radius(t)
  u.uSoft.value = layer.soft
  u.uAspect.value = p.w / p.h
  u.uOpacity.value = p.opacity
  material.side = sideOf(layer, doubleSided)
  useInvalidateOn(t)
  return <Card p={p} order={order} material={material} />
}

const MAX_LIGHTS = 16
// 每团光是一个高斯形的亮斑：中心最亮，往外平缓地暗下去；几团相加
const lightFragment = /* glsl */ `
uniform vec2 uAt[${MAX_LIGHTS}];
uniform float uR[${MAX_LIGHTS}];
uniform float uS[${MAX_LIGHTS}];
uniform int uCount;
uniform float uAspect;
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float sum = 0.0;
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    if (i >= uCount) break;
    vec2 d = (vUv - uAt[i]) * vec2(uAspect, 1.0);
    sum += uS[i] * exp(-dot(d, d) / (uR[i] * uR[i]));
  }
  gl_FragColor = vec4(uColor * min(sum, 1.0) * uOpacity, 1.0);
}
`
function LightCard({ layer, t, order, spread, doubleSided }: Props & { layer: LightLayer }) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uAt: { value: Array.from({ length: MAX_LIGHTS }, () => [0, 0]).flat() },
          uR: { value: new Array(MAX_LIGHTS).fill(0.1) },
          uS: { value: new Array(MAX_LIGHTS).fill(0) },
          uCount: { value: 0 },
          uAspect: { value: 1 },
          // 直接按屏幕上的颜色值相加，不做色彩空间换算
          uColor: { value: new Color(layer.color).convertLinearToSRGB().toArray() },
          uOpacity: { value: 1 },
        },
        vertexShader: cloudVertex,
        fragmentShader: lightFragment,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    [layer.color],
  )
  const p = placement(layer, t, spread)
  const u = material.uniforms
  const n = Math.min(MAX_LIGHTS, layer.lights.length)
  u.uCount.value = n
  u.uAt.value = Array.from({ length: MAX_LIGHTS }, (_, i) => {
    if (i >= n) return [0, 0]
    const at = layer.lights[i].at
    return typeof at === 'function' ? at(t) : at
  }).flat()
  u.uR.value = Array.from({ length: MAX_LIGHTS }, (_, i) => (i < n ? layer.lights[i].radius : 0.1))
  u.uS.value = Array.from({ length: MAX_LIGHTS }, (_, i) => (i < n ? layer.lights[i].strength(t) : 0))
  u.uAspect.value = p.w / p.h
  u.uOpacity.value = p.opacity
  material.side = sideOf(layer, doubleSided)
  useInvalidateOn(t)
  return <Card p={p} order={order} material={material} />
}
// ---- 矢量纸片 ----
const shapeVertex = /* glsl */ `
attribute vec2 cpos;
varying vec2 vC;
void main() {
  vC = cpos;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
// 平涂的颜色乘一层纸纹。颜色和纸纹都直接按屏幕上的颜色值算（和 2D 画布的“正片叠底”一样），不做色彩空间换算
const grainFragment = /* glsl */ `
uniform sampler2D map;
uniform vec3 uColor;
uniform vec4 uBox;
uniform float uMapOpacity;
uniform float uOpacity;
varying vec2 vC;
void main() {
  vec2 uv = (vC - uBox.xy) / (uBox.zw - uBox.xy);
  vec3 g = texture2D(map, vec2(uv.x, 1.0 - uv.y)).rgb;
  gl_FragColor = vec4(uColor * mix(vec3(1.0), g, uMapOpacity), uOpacity);
}
`
// 轮廓当取景框，露出贴图的一部分；贴图范围以外不画
const pictureFragment = /* glsl */ `
uniform sampler2D map;
uniform vec4 uBox;
uniform float uOpacity;
varying vec2 vC;
void main() {
  vec2 uv = (vC - uBox.xy) / (uBox.zw - uBox.xy);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  vec4 c = texture2D(map, vec2(uv.x, 1.0 - uv.y));
  gl_FragColor = vec4(c.rgb, c.a * uOpacity);
  #include <colorspace_fragment>
}
`
/** 多边形（画布像素）→ 三角面的顶点。position 是纸片上的位置（-0.5–0.5，y 朝上），cpos 是画布像素 */
function fillGeometry(polys: number[][], box: [number, number, number, number]) {
  const pos: number[] = []
  const cpos: number[] = []
  const bw = box[2] - box[0]
  const bh = box[3] - box[1]
  for (const poly of polys) {
    const pts: Vector2[] = []
    for (let i = 0; i < poly.length; i += 2) pts.push(new Vector2(poly[i], poly[i + 1]))
    for (const tri of ShapeUtils.triangulateShape(pts, [])) {
      for (const k of tri) {
        pos.push((pts[k].x - box[0]) / bw - 0.5, 0.5 - (pts[k].y - box[1]) / bh, 0)
        cpos.push(pts[k].x, pts[k].y)
      }
    }
  }
  return { pos: new Float32Array(pos), cpos: new Float32Array(cpos) }
}
/** 沿多边形的边拉一条等宽的带子（勾线）；拐角按两边法线的平分线接，尖角最多伸出线宽的两倍 */
function strokeGeometry(polys: number[][], box: [number, number, number, number], width: number) {
  const pos: number[] = []
  const bw = box[2] - box[0]
  const bh = box[3] - box[1]
  const put = (x: number, y: number) => pos.push((x - box[0]) / bw - 0.5, 0.5 - (y - box[1]) / bh, 0)
  for (const poly of polys) {
    const n = poly.length / 2
    const inner: [number, number][] = []
    const outer: [number, number][] = []
    for (let i = 0; i < n; i++) {
      const x = poly[2 * i], y = poly[2 * i + 1]
      const a = ((i - 1 + n) % n) * 2, b = ((i + 1) % n) * 2
      const d1 = [x - poly[a], y - poly[a + 1]], d2 = [poly[b] - x, poly[b + 1] - y]
      const l1 = Math.hypot(d1[0], d1[1]) || 1, l2 = Math.hypot(d2[0], d2[1]) || 1
      const n1 = [d1[1] / l1, -d1[0] / l1], n2 = [d2[1] / l2, -d2[0] / l2]
      let mx = n1[0] + n2[0], my = n1[1] + n2[1]
      const ml = Math.hypot(mx, my) || 1
      mx /= ml; my /= ml
      const k = (width / 2) / Math.max(0.5, mx * n1[0] + my * n1[1])
      inner.push([x - mx * k, y - my * k]); outer.push([x + mx * k, y + my * k])
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      put(...inner[i]); put(...outer[i]); put(...outer[j])
      put(...inner[i]); put(...outer[j]); put(...inner[j])
    }
  }
  return new Float32Array(pos)
}
function ShapeCard({ layer, t, order, spread }: Props & { layer: ShapeLayer }) {
  const grain = layer.mapMode === 'grain'
  const map = useTexture(layer.map)
  const colorSpace = grain ? NoColorSpace : SRGBColorSpace
  useLayoutEffect(() => {
    // Petals share a static texture. Changing the outline never requires uploading its pixels again.
    if (map.colorSpace !== colorSpace) {
      map.colorSpace = colorSpace
      map.needsUpdate = true
    }
  }, [map, colorSpace])
  const fill = useMemo(() => new BufferGeometry(), [])
  const line = useMemo(() => new BufferGeometry(), [])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          map: { value: null },
          uColor: { value: [1, 1, 1] },
          uBox: { value: [0, 0, 1, 1] },
          uMapOpacity: { value: 1 },
          uOpacity: { value: 1 },
        },
        vertexShader: shapeVertex,
        fragmentShader: grain ? grainFragment : pictureFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
    [grain],
  )
  const lineMaterial = useMemo(() => new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide }), [])
  const p = placement(layer, t, spread)
  const polys = layer.outline(t)
  const g = fillGeometry(polys, layer.box)
  fill.setAttribute('position', new BufferAttribute(g.pos, 3))
  fill.setAttribute('cpos', new BufferAttribute(g.cpos, 2))
  const stroke = layer.stroke?.(t)
  if (stroke) {
    line.setAttribute('position', new BufferAttribute(strokeGeometry(polys, layer.box, stroke.width), 3))
    lineMaterial.color = new Color(stroke.color)
    lineMaterial.opacity = p.opacity
  }
  const u = material.uniforms
  u.map.value = map
  u.uBox.value = layer.mapBox(t)
  u.uMapOpacity.value = layer.mapOpacity?.(t) ?? 1
  u.uOpacity.value = p.opacity
  // 直接按屏幕上的颜色值算，不做色彩空间换算
  if (layer.color) u.uColor.value = new Color(layer.color(t)).convertLinearToSRGB().toArray()
  useInvalidateOn(t)
  useInvalidateOn(map)
  if (p.opacity <= 0) return null
  return (
    <group position={[p.px, 0, p.pz]} rotation={[0, p.yaw, 0]}>
      <group position={[p.x - p.px, p.y, p.z - p.pz]} scale={[p.w, p.h, 1]}>
        <mesh renderOrder={order} geometry={fill} material={material} frustumCulled={false} />
        {stroke && <mesh renderOrder={order + 0.5} geometry={line} material={lineMaterial} frustumCulled={false} />}
      </group>
    </group>
  )
}
export function LayerCard(props: Props) {
  const { layer } = props
  switch (layer.kind) {
    case 'plate':
      return <PlateCard {...props} layer={layer} />
    case 'sequence':
      return <SequenceCard {...props} layer={layer} />
    case 'cloud':
      return <CloudCard {...props} layer={layer} />
    case 'shade':
      return <ShadeCard {...props} layer={layer} />
    case 'light':
      return <LightCard {...props} layer={layer} />
    case 'shape':
      return <ShapeCard {...props} layer={layer} />
    case 'color': {
      const p = placement(layer, props.t, props.spread)
      return (
        <Card p={p} order={props.order}>
          <meshBasicMaterial
            color={new Color(layer.color)}
            toneMapped={false}
            depthWrite={false}
            transparent
            opacity={p.opacity}
            side={sideOf(layer, props.doubleSided)}
          />
        </Card>
      )
    }
  }
}

/** 一个镜头的全部画片，从远到近 */
export function ShotLayers({ shot, frame, spread, doubleSided }: { shot: FilmShot; frame: number; spread?: Spread; doubleSided?: boolean }) {
  const t = frame / FILM_FPS
  return (
    <>
      {shot.layers.map((l, i) => (
        <LayerCard key={l.id} layer={l} t={t} order={i} spread={spread} doubleSided={doubleSided} />
      ))}
    </>
  )
}

/** 拆解视图里某一层当前的位置，标签和俯视图用 */
export function layerPlacement(layer: FilmLayer, frame: number, spread?: Spread) {
  return placement(layer, frame / FILM_FPS, spread)
}
