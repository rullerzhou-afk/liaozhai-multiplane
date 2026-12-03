// 第 17 镜 · 他站在云上（样片 0:41.000–0:44.500，3.5 秒）。
// 画中世界：他站在一小朵云上四下张望。固定机位；上面一排卷云往左飘，下面一排往右飘，天不动，他和脚下的小云轻轻浮着。
// 层：天 → 上面一排卷云 → 他和小云 → 下面一排卷云 → 接第 16 镜的两大团卷云（开头盖满画面，往两边散开）。
// v1 是硬切；鹿鹿 11-30 说“承接16镜的时候，难道不是云散开吗？”。v2：第 16 镜结尾盖满画面的那两团云（同一张纸片、同一个位置）
// 放在最前面，开头 0.7 秒往左右两边散开，露出他站在云上。
import data from '../data/s17-on-clouds.json'
import d16 from '../data/s16-clouds-close.json'
import { smooth } from '../geometry'
import type { FilmShot } from '../types'
import { CANVAS, FULL, at, dirOf, frameUrls, plate, shift, type Box } from './kit'
const dir16 = dirOf('s16-clouds-close')
/** 和第 16 镜一样：两团云的纸片按画面中心放大 6% */
const grow = (b: number[]): Box => [1280 + (b[0] - 1280) * 1.06, 720 + (b[1] - 720) * 1.06, 1280 + (b[2] - 1280) * 1.06, 720 + (b[3] - 720) * 1.06]
const BOX_L = grow(d16.layers['cloud-left'].canvas_box)
const BOX_R = grow(d16.layers['cloud-right'].canvas_box)
const PART = 0.7
/** 散开：左边那团往左挪到右边缘出画，右边那团往右 */
const part = (t: number) => smooth(t / PART)
/** v3（鹿鹿 11-30：“应该是先两边散开，然后男主升上来，上下云一起跟着通过移动出现在画面内”）：
 * 散开时画面里只有天；0.45 秒起他从画面下面升上来，上面一排卷云从画面上面落下来、下面一排从下面升上来，一起到位 */
/** v4（鹿鹿 11-30：“我希望这个云和这个身体上身有一点不一样的缓动”）：三样各用各的缓动，不再一起到位。
 * - 他：0.4 秒起升上来，先快后慢，到位时略冲过头 18 像素再落回，像踩着云浮上来（1.65 秒停稳）
 * - 下排卷云（离摄影机近）：0.3 秒起先动，一路减速，1.2 秒到位，比他早
 * - 上排卷云（远）：0.6 秒起才落下来，慢进慢出，1.9 秒到位，比他晚 */
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const easeOutBack = (x: number) => {
  const c = 0.7 // 冲过头约 1.8%（升 1000 像素冲过 18 像素）
  const u = clamp01(x) - 1
  return 1 + (c + 1) * u * u * u + c * u * u
}
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
const easeInOutSine = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x))
const rise = (t: number) => easeOutBack((t - 0.4) / 1.25)
const enterBottom = (t: number) => easeOutCubic((t - 0.3) / 0.9)
const enterTop = (t: number) => easeInOutSine((t - 0.6) / 1.3)
const dir = dirOf('s17-on-clouds')
const L = data.layers
const V = data.drift_px_per_s
const MV = L['man-video']
const Z = { sky: 0, top: 10, man: 20, bottom: 30, part: 45 }
export const s17OnClouds: FilmShot = {
  id: 's17-on-clouds',
  number: 17,
  name: '他站在云上',
  note: '画中世界，固定机位。开头接第 16 镜盖满画面的两团卷云，0.7 秒里往两边散开，只露出天；接着他踩着小云从下面升上来，上下两排卷云从画外一起移进来。之后上排往左飘、下排往右飘（约每秒 67 像素），他轻轻浮着。',
  ref: { start: 41.0, end: 44.5 },
  frames: 84,
  camera: () => FULL,
  breakdownView: { position: [120, 40, 160], target: [0, 0, 15] },
  layers: [
    plate(dir, 'sky', '天', L.sky.file, L.sky.canvas_box as Box, Z.sky),
    plate(dir, 'clouds-top', '上面一排卷云', L['clouds-top'].file, L['clouds-top'].canvas_box as Box, Z.top, {
      motionLabel: '从上面落进来，往左飘',
      motion: (t) => shift(V['clouds-top'] * t, -720 * (1 - enterTop(t)), Z.top),
    }),
    {
      // 11-30 起他是生成的视频（首尾帧），按品红抠图，12 帧/秒逐格换；整张照旧从下面升上来、轻轻浮着
      id: 'man',
      name: '他和脚下的小云（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图；从下面升上来，轻轻浮着',
      frames: frameUrls(dir, MV.dir, MV.frames),
      fps: MV.fps,
      start: 0,
      ...at(MV.box as Box, Z.man),
      motion: (t) => shift(0, 1000 * (1 - rise(t)) + 5 * Math.sin((2 * Math.PI * t) / 2.6), Z.man),
    },
    plate(dir, 'clouds-bottom', '下面一排卷云', L['clouds-bottom'].file, L['clouds-bottom'].canvas_box as Box, Z.bottom, {
      motionLabel: '从下面升进来，往右飘',
      motion: (t) => shift(V['clouds-bottom'] * t, 780 * (1 - enterBottom(t)), Z.bottom),
    }),
    {
      id: 'part-back',
      name: '云的底色（接第 16 镜）',
      kind: 'color',
      color: '#67a3ba',
      motionLabel: '0.06–0.2 秒淡出（云散开、中间露缝以前）',
      motion: (t) => ({ opacity: 1 - smooth((t - 0.06) / 0.14) }),
      ...at([0, 0, CANVAS.width, CANVAS.height], Z.part - 0.1),
    },
    plate(dir16, 'part-left', '散开的卷云（左）', d16.layers['cloud-left'].file, BOX_L, Z.part, {
      motionLabel: `开头 ${PART} 秒往左散开`,
      motion: (t) => shift(-(BOX_L[2] + 40) * part(t), 0, Z.part),
    }),
    plate(dir16, 'part-right', '散开的卷云（右）', d16.layers['cloud-right'].file, BOX_R, Z.part + 0.1, {
      motionLabel: `开头 ${PART} 秒往右散开`,
      motion: (t) => shift((CANVAS.width - BOX_R[0] + 40) * part(t), 0, Z.part + 0.1),
    }),
  ],
}
