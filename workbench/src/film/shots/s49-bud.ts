// 第 49 镜 · 花苞微开（样片 2:05.417–2:09.600，4.2 秒）。
// 出画后她手里的莲花：一圈暖光里，合着的花苞慢慢开成一朵露出莲蓬的莲花，最后渐暗到黑场。固定机位。
// 层：去掉花头的整格（花托、花茎、手一直是这一张）→ 花头（五档：花苞、刚松开、半开、开得更大、全开，逐档换）→ 黑（渐暗）。
// v3 鹿鹿看了说“还是粗糙。。。甚至下面的花梗都有点对不上”：那时花头连着一截花托盖在花苞那张上，切口对不上。
// v4：花托花茎只在底图上有一个，花头纸片不带花托，各自按画上的花托位置对齐；档数加到五档；每档停留时花头慢慢放大一点，像花瓣在张开。
import data from '../data/s49-bud.json'
import type { FilmShot } from '../types'
import { CANVAS, FULL, after, at, dirOf, plate, shift, type Box } from './kit'
// 原六张景片统一做寺内配色，五档花形、位置与曝光沿用确认版。
const dir = dirOf('s49-bud/temple-grade-v1')
const L = data.layers as Record<string, { file: string; box: number[] }>
/** 每档出现的时刻（秒）。样片：0.62 秒还是花苞，1.21 秒半开，1.79 秒开得更大，2.37 秒全开露出莲蓬 */
const AT: Record<string, number> = { a: 0, a2: 0.6, b: 1.05, b2: 1.55, c: 2.05 }
const ORDER = data.stages
const until = (i: number) => (i + 1 < ORDER.length ? AT[ORDER[i + 1]] : 99)
/** 花托的位置（画布像素）：花头绕这一点放大 */
const [CX, CY] = data.plate_cup
/** 一档停留期间花头从 0.97 倍放大到 1 倍（最后一档放大到 1.02 倍就停） */
const swell = (t: number, i: number) => {
  const t0 = AT[ORDER[i]]
  const t1 = Math.min(until(i), t0 + 0.6)
  const k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))
  return i + 1 < ORDER.length ? 0.97 + 0.03 * k : 0.98 + 0.04 * k
}
export const s49Bud: FilmShot = {
  id: 's49-bud',
  number: 49,
  name: '花苞微开',
  note: '固定机位，她手里的莲花在一圈暖光里慢慢开。花托、花茎和手是底图上同一张，花头是另一张纸片，分五档逐档换；每档停留时花头慢慢放大一点。最后 0.6 秒渐暗到黑场。',
  ref: { start: 125.417, end: 129.6 },
  frames: 100,
  camera: () => FULL,
  layers: [
    plate(dir, 'plate', '去掉花头的整格', L.plate.file, L.plate.box as Box, 0),
    ...ORDER.map((n, i) => {
      const b = L[`head-${n}`].box
      const z = 0.3 + 0.05 * i
      // 绕花托放大：纸片中心到花托的距离跟着缩放
      const ccx = (b[0] + b[2]) / 2
      const ccy = (b[1] + b[3]) / 2
      return plate(dir, `head-${n}`, ['花苞', '刚松开', '半开', '开得更大', '全开'][i], L[`head-${n}`].file, b as Box, z, {
        motionLabel: i === 0 ? `${until(i)} 秒换下一档，停留时慢慢张开` : `${AT[n]} 秒换上，停留时慢慢张开`,
        motion: (t: number) => {
          const on = after(t, AT[n]) * (1 - after(t, until(i)))
          const s = swell(t, i)
          const d = shift((ccx - CX) * (s - 1), (ccy - CY) * (s - 1), z)
          return { ...d, opacity: on, scale: s }
        },
      })
    }),
    {
      id: 'black',
      name: '黑（渐暗）',
      kind: 'color',
      color: '#000000',
      motionLabel: '3.43 秒起渐暗',
      motion: (t) => ({ opacity: after(t, 3.43, 0.58) }),
      ...at([0, 0, CANVAS.width, CANVAS.height], 5),
    },
  ],
}
