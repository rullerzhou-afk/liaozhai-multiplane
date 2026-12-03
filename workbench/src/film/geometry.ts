// 画布像素和场景厘米之间的换算。一个分层镜头的素材都按同一张“画布”（概念图）的像素坐标摆位。
import type { Vec3 } from '../scene/types'
import { halfExtent } from '../shots/geometry'

export interface Canvas2D {
  /** 画布像素尺寸 */
  width: number
  height: number
  /** 每像素多少厘米 */
  cmPerPx: number
}

/** 视野宽度与距离的比：halfExtent(d).halfWidth = d * K_W */
const K_W = halfExtent(1).halfWidth

/** 画布上的点 → 场景里 z = 0 平面上的点（画布中心在原点，y 朝上） */
export function canvasToWorld(c: Canvas2D, px: number, py: number) {
  return { x: (px - c.width / 2) * c.cmPerPx, y: (c.height / 2 - py) * c.cmPerPx }
}

/**
 * 摄影机取景：画布上以 (cx, cy) 为中心、宽 vw 像素的一块，正好填满画面。
 * 返回摄影机位置；离 z = 0 平面的距离由取景宽度决定。
 */
export function cameraForView(c: Canvas2D, cx: number, cy: number, vw: number): Vec3 {
  const p = canvasToWorld(c, cx, cy)
  return { x: p.x, y: p.y, z: (vw * c.cmPerPx) / 2 / K_W }
}

/**
 * 把画布上的一块摆成一张画片。
 * 画片放在深度 z；为了让它在参考机位里看起来和贴在 z = 0 上一样大、一样位置，
 * 按参考机位到两个平面的距离比缩小并朝镜头轴收拢。这就是多层摄影台上“近的画画小一点”的道理。
 */
export function placeBox(c: Canvas2D, box: [number, number, number, number], z: number, ref: Vec3) {
  const [x0, y0, x1, y1] = box
  const center = canvasToWorld(c, (x0 + x1) / 2, (y0 + y1) / 2)
  const s = (ref.z - z) / ref.z
  return {
    x: ref.x + (center.x - ref.x) * s,
    y: ref.y + (center.y - ref.y) * s,
    z,
    width: (x1 - x0) * c.cmPerPx * s,
    height: (y1 - y0) * c.cmPerPx * s,
  }
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const smooth = (u: number) => {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}

/**
 * 关键帧插值：每个分量用单调三次曲线（Fritsch–Carlson），经过每个关键帧、速度连续、不会冲过头。
 * keys 按时间排好；t 超出两端时停在端点。
 */
export function keyframes(keys: { t: number; v: number[] }[], t: number): number[] {
  const n = keys.length
  if (t <= keys[0].t) return [...keys[0].v]
  if (t >= keys[n - 1].t) return [...keys[n - 1].v]
  let i = 0
  while (keys[i + 1].t < t) i++
  const dim = keys[0].v.length
  const out: number[] = []
  for (let c = 0; c < dim; c++) {
    const xs = keys.map((k) => k.t)
    const ys = keys.map((k) => k.v[c])
    const d: number[] = []
    for (let j = 0; j < n - 1; j++) d.push((ys[j + 1] - ys[j]) / (xs[j + 1] - xs[j]))
    const m: number[] = [d[0]]
    for (let j = 1; j < n - 1; j++) m.push(d[j - 1] * d[j] <= 0 ? 0 : (d[j - 1] + d[j]) / 2)
    m.push(d[n - 2])
    for (let j = 0; j < n - 1; j++) {
      if (d[j] === 0) {
        m[j] = 0
        m[j + 1] = 0
        continue
      }
      const a = m[j] / d[j]
      const b = m[j + 1] / d[j]
      const h = a * a + b * b
      if (h > 9) {
        const k = 3 / Math.sqrt(h)
        m[j] = k * a * d[j]
        m[j + 1] = k * b * d[j]
      }
    }
    const h = xs[i + 1] - xs[i]
    const u = (t - xs[i]) / h
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1
    const h10 = u ** 3 - 2 * u ** 2 + u
    const h01 = -2 * u ** 3 + 3 * u ** 2
    const h11 = u ** 3 - u ** 2
    out.push(h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1])
  }
  return out
}
