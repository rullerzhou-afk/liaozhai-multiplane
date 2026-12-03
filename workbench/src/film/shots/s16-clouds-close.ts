// 第 16 镜 · 卷云合拢（样片约 0:39.917–0:41.000，1.1 秒）。
// 推进莲花里的山水世界，两大团卷云从左右两边合拢，盖满画面，接第 17 镜他站在云上。
// 层：莲花和山水世界 → 左边一团卷云 → 右边一团卷云（同一张左右翻过来）。
// 摄影机继续往里推（样片量的：每 0.25 秒放大约 6%，画面略往下走）；两团云跟着摄影机走，只往中间滑。
import data from '../data/s16-clouds-close.json'
import { keyframes } from '../geometry'
import type { FilmShot } from '../types'
import { CANVAS, FULL, after, at, dirOf, plate, shift, type Box } from './kit'
const dir = dirOf('s16-clouds-close')
const L = data.layers
const Z = { plate: 0, cloud: 30 }
/** 底图是按样片 39.75 秒那一格画的，这一镜从 39.917 秒开始，所以开头已经推进了 0.167 秒 */
const T0 = 0.167
const zoom = (t: number) => Math.pow(1.06, (t + T0) / 0.25)
/** 画面往下走：每 0.25 秒约 16 像素（画布），即摄影机往上 */
const lift = (t: number) => (16 * (t + T0)) / 0.25
const camAt = (t: number) => ({ x: FULL.x, y: FULL.y + lift(t) * CANVAS.cmPerPx, z: FULL.z / zoom(t) })
/** 左边那团云的右边缘位置按样片量的（画布像素）：0.08 秒露出 280、0.33 秒到 1120、0.58 秒差不多盖满。
 * 0.75 秒滑到这张画好的位置为止（再往里滑，云的外边缘会露出来），这时两团云在画面中间重叠约 600 像素，盖满整个画面 */
/** 两团云的纸片按画面中心放大 6%：合拢以后两团云的上沿在画面正中留了一个小缺口，放大一点盖住 */
const grow = (b: number[]): Box => [1280 + (b[0] - 1280) * 1.06, 720 + (b[1] - 720) * 1.06, 1280 + (b[2] - 1280) * 1.06, 720 + (b[3] - 720) * 1.06]
const BOX_L = grow(L['cloud-left'].canvas_box)
const BOX_R = grow(L['cloud-right'].canvas_box)
const RIGHT_EDGE = BOX_L[2]
const LEFT = [
  { t: 0, v: [-RIGHT_EDGE] },
  { t: 0.083, v: [280 - RIGHT_EDGE] },
  { t: 0.333, v: [1120 - RIGHT_EDGE] },
  { t: 0.583, v: [1450 - RIGHT_EDGE] },
  { t: 0.75, v: [0] },
]
/** 两团云跟着摄影机走（离摄影机的距离不变），再按上面的路线往中间滑 */
const cloudPose = (t: number, sign: number) => {
  const c = camAt(t)
  const s = shift(sign * keyframes(LEFT, t)[0], 0, Z.cloud)
  return { dx: s.dx, dy: c.y - FULL.y, dz: c.z - FULL.z }
}
export const s16CloudsClose: FilmShot = {
  id: 's16-clouds-close',
  number: 16,
  name: '卷云合拢',
  note: '摄影机继续推进莲花里的山水世界，两大团卷云从左右合拢盖满画面。两团云是同一张左右翻过来，跟着摄影机走，只往中间滑。',
  ref: { start: 958 / 24, end: 41.0 },
  frames: 26,
  camera: (k) => camAt(k / 24),
  breakdownView: { position: [150, 40, 170], target: [0, 0, 20] },
  layers: [
    plate(dir, 'plate', '莲花和山水世界', L.plate.file, L.plate.canvas_box as Box, Z.plate),
    {
      // 两团云合拢以后，上沿正中还会漏出几个像素的底图；云后面垫一层云的底色，0.6 秒起淡入，只从缝里看得到
      id: 'cloud-back',
      name: '云的底色',
      kind: 'color',
      color: '#67a3ba',
      motionLabel: '0.6 秒起淡入',
      motion: (t) => {
        const c = camAt(t)
        return { dy: c.y - FULL.y, dz: c.z - FULL.z, opacity: after(t, 0.6, 0.15) }
      },
      ...at([0, 0, CANVAS.width, CANVAS.height], Z.cloud - 0.1),
    },
    plate(dir, 'cloud-left', '左边的卷云', L['cloud-left'].file, BOX_L, Z.cloud, {
      motionLabel: '跟着摄影机，往右合拢',
      motion: (t) => cloudPose(t, 1),
    }),
    plate(dir, 'cloud-right', '右边的卷云', L['cloud-right'].file, BOX_R, Z.cloud + 0.1, {
      motionLabel: '跟着摄影机，往左合拢',
      motion: (t) => cloudPose(t, -1),
    }),
  ],
}
