// 矢量花瓣共用的算式（第 15 镜花开、第 37 镜花合）。
// 一片花瓣十个数：花根 (bx,by)、花尖 (tx,ty)、从花根往花尖看左右两边的半宽 wl、wr、整片往左弯多少 bend，
// 再加三个调胖瘦的数：最宽处靠花根多近 a1、花尖一段从哪里开始收 a2、收得多尖 k2（不写就是 0.08、0.72、0.9）。
// 都是画布像素。
export type PetalPose = number[]
export interface PetalNow { bx: number; by: number; tx: number; ty: number; wl: number; wr: number; bend: number; a1: number; a2: number; k2: number }

/** 姿态换成好插值的量：花根、花尖相对花根的角度和长度、两边半宽、弯、三个胖瘦。按这些量插值，花瓣是绕花根转过去的，不会中途缩短 */
export const petalPolar = (p: PetalPose): number[] => {
  const dx = p[2] - p[0]
  const dy = p[3] - p[1]
  return [p[0], p[1], Math.atan2(dy, dx), Math.hypot(dx, dy), p[4], p[5], p[6], p[7] ?? 0.08, p[8] ?? 0.72, p[9] ?? 0.9]
}
export const petalFromPolar = (v: number[]): PetalNow => {
  const [bx, by, ang, len, wl, wr, bend, a1, a2, k2] = v
  return { bx, by, tx: bx + Math.cos(ang) * len, ty: by + Math.sin(ang) * len, wl, wr, bend, a1, a2, k2 }
}

const SIDE = 22 // 每条边取多少点
/** 一片花瓣的轮廓：花根一个点，两边各一段三次曲线到花尖（桃形），取成多边形 [x0, y0, x1, y1, ...] */
export const petalOutline = (q: PetalNow): number[] => {
  const ax = q.tx - q.bx
  const ay = q.ty - q.by
  const len = Math.hypot(ax, ay) || 1
  const ux = ax / len
  const uy = ay / len
  const nx = uy // 从花根往花尖看的左手边
  const ny = -ux
  const pt = (side: number, w: number, along: number, bendK: number): [number, number] => {
    const lat = side * w + q.bend * bendK
    return [q.bx + nx * lat + ux * len * along, q.by + ny * lat + uy * len * along]
  }
  const b: [number, number] = [q.bx, q.by]
  const tip: [number, number] = [q.tx, q.ty]
  const out: number[] = []
  const bez = (p0: [number, number], p1: [number, number], p2: [number, number], p3: [number, number]) => {
    for (let i = 0; i < SIDE; i++) {
      const u = i / SIDE
      const v = 1 - u
      out.push(
        v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
        v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
      )
    }
  }
  bez(b, pt(1, q.wl * 1.72, q.a1, 0.3), pt(1, q.wl * q.k2, q.a2, 1), tip)
  bez(tip, pt(-1, q.wr * q.k2, q.a2, 1), pt(-1, q.wr * 1.72, q.a1, 0.3), b)
  return out
}

/** 几个时刻的轮廓合起来的范围，外面留一圈边（一片花瓣那张纸片的大小） */
export const outlineBox = (at: (t: number) => number[], t0: number, t1: number, pad = 12): [number, number, number, number] => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  for (let k = 0; k <= 72; k++) {
    const o = at(t0 + ((t1 - t0) * k) / 72)
    for (let i = 0; i < o.length; i += 2) {
      x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i])
      y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1])
    }
  }
  return [Math.floor(x0) - pad, Math.floor(y0) - pad, Math.ceil(x1) + pad, Math.ceil(y1) + pad]
}
