// 第 12 镜 · 火苗被吹倒（样片 0:28.792–0:30.292，1.5 秒）。
// 固定机位的油灯特写：一阵风，火苗往左倒下去，只剩一小朵贴着灯芯趴着，灯盏跟着暗下来。
// 层：深蓝的底 → 油灯（暗的）→ 油灯（亮的，跟着火苗大小淡出）→ 火苗（脚本逐格画，12 帧/秒）。样片这一镜火苗周围没有光晕，所以不加光。
import data from '../data/s12-flame-blown.json'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, smoothSeries, type Box } from './kit'

const dir = dirOf('s12-flame-blown')
const L = data.layers
const Z = { back: 0, lamp: 20, flame: 20.2 }
const f = L.flame
/** 火苗大小（相对一开始的高） */
const size = smoothSeries(
  f.shapes.map(([h]) => h / f.shapes[0][0]),
  f.fps,
)

export const s12FlameBlown: FilmShot = {
  id: 's12-flame-blown',
  number: 12,
  name: '火苗被吹倒',
  note: '固定机位的油灯特写。火苗往左倒下去，只剩一小朵贴着灯芯；灯盏跟着从暖色暗成灰白。',
  ref: { start: 691 / 24, end: 727 / 24 },
  frames: 36,
  camera: () => FULL,
  breakdownView: { position: [90, 30, 150], target: [0, -5, 15] },
  layers: [
    plate(dir, 'back', '深蓝的底', L.back.file, L.back.box as Box, Z.back),
    plate(dir, 'lamp', '油灯', L.lamp.file, L.lamp.canvas_box as Box, Z.lamp),
    plate(dir, 'lamp-lit', '油灯（被火苗照亮）', L['lamp-lit'].file, L['lamp-lit'].canvas_box as Box, Z.lamp + 0.05, {
      motionLabel: '跟着火苗变暗',
      motion: (t) => ({ opacity: Math.min(1, Math.max(0, size(t)) ** 0.8) }),
    }),
    {
      id: 'flame',
      name: '火苗',
      kind: 'sequence',
      motionLabel: '逐格换图',
      frames: frameUrls(dir, f.dir, f.frames),
      fps: f.fps,
      start: 0,
      ...at(f.box as Box, Z.flame),
    },
  ],
}
