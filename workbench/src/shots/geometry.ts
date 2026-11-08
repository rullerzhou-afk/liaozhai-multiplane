// 视野计算。镜头画面和俯视图共用这里的数值。

export const FPS = 12
export const ASPECT = 16 / 9
export const FOV_DEG = 40

const halfTan = Math.tan(((FOV_DEG / 2) * Math.PI) / 180)

/** 距离 d 处可见范围的半高、半宽 */
export function halfExtent(d: number) {
  const h = d * halfTan
  return { halfHeight: h, halfWidth: h * ASPECT }
}

/** 水平半视角（弧度），俯视图画视野线用 */
export const halfHorizontalFov = Math.atan(halfTan * ASPECT)

export function smoothstep(t: number) {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}
