// 第 5 镜 · 他近景拿起灯（样片 0:11.583–0:13.333，1.75 秒）。
// 固定机位的胸像。他站在供桌前，右手把油灯从画面下面举上来，停在脸的右边；灯光从下往上照亮他的脸和身后的坐佛。
// 12-01 重做：11-29 那版（胸像一张、手和灯一张纸片斜着滑上来）退回了，灯是朝镜头举起来的，平的纸片滑上去像贴纸。
// 现在胸像、手和灯整个是首尾帧生成的视频（首尾帧是在样片那一格上只换背景成品红的），按品红抠图逐格换；灯光跟着视频里火苗的位置走。
// 背景是第 4 镜那一套画片（坐佛空板、供桌和供品、四朵火苗、烛光、烟），没有另画：
// 样片里这一镜的背景正好是第 4 镜画面放大两倍、中心在第 4 镜画布的 (1292, 600)，是拿两镜做多档缩放匹配量出来的。
// 这一镜的摄影机离得近，所以那一套画片按两倍大重新摆了一遍（供桌离背景 12 厘米），他和手在前面。
// 层（从远到近）：空殿那一套 → 他和手里的灯（视频）→ 灯光。
import { asset } from '../../scene/actors'
import data from '../data/s05-lift-lamp.json'
import { cameraForView, clamp, placeBox } from '../geometry'
import type { FilmLayer, FilmShot } from '../types'
import { HALL_CANVAS, HALL_Z, emptyHallLayers, type Box } from './s04-empty-hall'

const C = HALL_CANVAS
const FRAMES = 42
const dir = (f: string) => asset(`layers/s05-lift-lamp/${f}`)
const REF = cameraForView(C, 1280, 720, 2560)

/** 第 4 镜画布上的框 → 这一镜画布上的框：以 (1292, 600) 为中心放大两倍 */
const fromHall = ([x0, y0, x1, y1]: Box): Box => [
  (x0 - 1292) * 2 + 1280,
  (y0 - 600) * 2 + 720,
  (x1 - 1292) * 2 + 1280,
  (y1 - 600) * 2 + 720,
]
/** 深度（厘米）。空殿那一套整体压近一些：供桌离背景 12 厘米；他站在供桌前，手和灯再往前 */
const Z = { hall: { ...HALL_Z, pillar: 13, altar: 12, light: 12.1, flame: 12.15, smoke: 12.3, cushions: 16 }, man: 40, lampLight: 40.5 }

// ---- 灯光跟着视频里火苗的位置走 ----
// lamp_track 是视频每一张（12 帧/秒）里火苗中心在画布上的位置（量的），灯还没露出来的那几张是 null
const TR = data.lamp_track
const pts = TR.points
const firstSeen = pts.findIndex((p) => p !== null)
function lampAt(t: number): [number, number] | null {
  const x = t * TR.fps
  const k = Math.floor(x)
  const a = pts[Math.max(0, Math.min(pts.length - 1, k))]
  const b = pts[Math.max(0, Math.min(pts.length - 1, k + 1))]
  if (!a) return b ? (b as [number, number]) : null
  if (!b) return a as [number, number]
  const u = x - k
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
}
/** 灯还在画面下面时（样片里一开始胸前就有一团暖光），光已经有六成，露出来以后约 0.2 秒到满；之后轻轻起伏约正负一成 */
const on = (t: number) => 0.6 + 0.4 * clamp((t * TR.fps - firstSeen + 1) / 2.4, 0, 1)
/** 灯还没露出来时，光在画面底边下面一点（胸前那团暖光） */
const BELOW: [number, number] = [1390, 1560]
const flicker = (t: number) => 1 + 0.1 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23 + 1)
const uv = (t: number): [number, number] => {
  const p = t * TR.fps < firstSeen ? BELOW : lampAt(t) ?? (pts[firstSeen] as [number, number])
  return [p[0] / 2560, 1 - p[1] / 1440]
}
const MV = data.layers['man-video']
const lampLayers: FilmLayer[] = [
  {
    id: 'man',
    name: '他和手里的灯（视频抠图）',
    kind: 'sequence',
    motionLabel: '逐格换图（视频抠出来的）',
    frames: Array.from({ length: MV.frames }, (_, k) => dir(`${MV.dir}/${String(k).padStart(2, '0')}.webp`)),
    fps: MV.fps,
    start: 0,
    ...placeBox(C, MV.box as Box, Z.man, REF),
  },
  {
    id: 'lamp-light',
    name: '灯光',
    kind: 'light',
    motionLabel: '跟着视频里的火苗走',
    color: '#ffb44a',
    ...placeBox(C, [0, 0, 2560, 1440], Z.lampLight, REF),
    lights: [
      // 贴着火苗的一小团、照到四周的一大团
      { at: uv, radius: 70 / 1440, strength: (t) => 0.3 * on(t) * flicker(t) },
      { at: uv, radius: 420 / 1440, strength: (t) => 0.15 * on(t) * flicker(t) },
      // 他脸的右半边：灯举得越高离脸越近，照得越亮
      { at: [1470 / 2560, 1 - 560 / 1440], radius: 230 / 1440, strength: (t) => 0.36 * clamp((1300 - (t * TR.fps < firstSeen ? 1500 : lampAt(t)?.[1] ?? 1500)) / 500, 0, 1) * flicker(t) },
    ],
  },
]
export const s05LiftLamp: FilmShot = {
  id: 's05-lift-lamp',
  number: 5,
  name: '他拿起灯',
  note: '固定机位的胸像。右手把油灯从画面下面举到脸边，灯光跟着灯走，从下往上照亮他的脸和身后。他和手里的灯是 AI 生成的视频（首尾帧），按品红底抠出来逐格换；背景是第 4 镜那一套画片放大两倍重新摆的。',
  ref: { start: 11.583, end: 13.333 },
  frames: FRAMES,
  camera: () => REF,
  // 从右前方看：后面空殿那一套，前面是他和灯
  breakdownView: { position: [210, 60, 200], target: [10, -5, 30] },
  layers: [
    ...emptyHallLayers({ toCanvas: fromHall, z: Z.hall, only: ['plate', 'altar', 'candle-light', 'flame', 'smoke'] }),
    ...lampLayers,
  ],
}
