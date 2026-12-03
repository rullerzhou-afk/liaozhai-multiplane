// 第 38、39 镜 · 全黑里灯芯亮起；灯亮了，往后拉出他趴着的全景（样片 0:87.125–0:93.783）。接第 37 镜莲花合上，接第 40 镜手指收拢。
// 两镜共用一套画片（第 38 镜全黑，只看得见一粒火星和慢慢亮出来的灯；第 39 镜从灯的近景往后拉到全景）：
//   殿内的地面、墙脚和壁画下摆（明暗均匀的画）→ 趴着的他 → 油灯 → 灯光遮片（灯附近亮、远处暗而偏冷）→ 地上一摊暖光
//   → 灯后面墙上一片暖光 → 压暗遮片（整体从全黑亮起来）→ 亮开的遮片（从灯芯往外亮开）→ 火苗（逐格画，一粒火星长成一朵）→ 火苗的光。
// 遮片和暖光按样片后段（92.0、93.0、93.65 秒，灯早已亮好）拟合；亮起来的快慢按样片近景的平均亮度。
// 12-03 按色差报告补了两层（草稿，待鹿鹿确认）：样片灯前地上那一摊暖光更大、照到他伸着的手，上半截壁画更暗更冷。
// 按样片 50–129 格（往后拉那段）在画布坐标里拟合，数在 data 的 floor_pool、top_shade。
// 摄影机：87.1–90.0 秒停在油灯近景，90.0–93.35 秒往后拉到全景，快慢按样片逐段量的缩小倍数。
import data from '../data/s39-relight.json'
import { cameraForView, keyframes } from '../geometry'
import type { FilmLayer, FilmShot } from '../types'
import { CANVAS, at, dirOf, frameUrls, hex, plate, type Box } from './kit'
const dir = dirOf('s39-relight')
const L = data.layers
/** τ：从第 38 镜开头（样片 87.125 秒）起的秒数 */
const T38 = 87.125
const VC = data.view_close
const VW = data.view_wide
const PULL = data.pull
const lgs = PULL.steps.map(Math.log)
const LG_TOTAL = lgs.reduce((a, b) => a + b, 0)
function viewAt(tau: number): [number, number, number] {
  const t = T38 + tau
  if (t <= PULL.start) return [VC[0], VC[1], VC[2]]
  const x = (t - PULL.start) / PULL.step
  const i = Math.min(lgs.length, Math.floor(x))
  let acc = 0
  for (let k = 0; k < i; k++) acc += lgs[k]
  if (i < lgs.length) acc += lgs[i] * (x - i)
  const f = acc / LG_TOTAL
  const w = VC[2] * Math.pow(VW[2] / VC[2], f)
  const k = (w - VC[2]) / (VW[2] - VC[2])
  return [VC[0] + (VW[0] - VC[0]) * k, VC[1] + (VW[1] - VC[1]) * k, w]
}
const camAt = (tau: number) => {
  const [x, y, w] = viewAt(tau)
  return cameraForView(CANVAS, x, y, w)
}
/** 亮起来：样片近景的平均亮度（相对 90.2 秒）。88.4 秒起灯隐约看得见 */
const BRIGHT = [
  { t: 1.2, v: [0] },
  { t: 1.575, v: [0.07] },
  { t: 1.825, v: [0.22] },
  { t: 2.075, v: [0.4] },
  { t: 2.325, v: [0.56] },
  { t: 2.575, v: [0.71] },
  { t: 2.825, v: [0.84] },
  { t: 3.075, v: [1] },
]
const bright = (tau: number) => keyframes(BRIGHT, tau)[0]
/** 亮开的范围（按画布高度算的半径） */
const REACH = [
  { t: 1.3, v: [0.03] },
  { t: 1.6, v: [0.08] },
  { t: 1.9, v: [0.15] },
  { t: 2.2, v: [0.25] },
  { t: 2.6, v: [0.4] },
  { t: 3.0, v: [0.6] },
]
const FL = L.flame
/** 火苗的大小（0–1），按逐格画的那组插值，火苗的光跟着它 */
const growAt = (tau: number) => {
  const x = (T38 + tau - FL.start_ref) * FL.fps
  if (x < 0) return 0
  const k = Math.min(FL.grow.length - 1, Math.floor(x))
  return FL.grow[k]
}
/** 火苗底（灯碗口上 2 像素）和亮开的中心 */
const FLAME_U = (FL.box[0] + FL.box[2]) / 2 / CANVAS.width
const FLAME_BASE_Y = FL.box[3] - 6
const FLAME_UV: [number, number] = [FLAME_U, 1 - (FLAME_BASE_Y - 20) / CANVAS.height]
/** 火苗的光落在火苗中间：火星时就在灯芯上，长大以后往上移到火苗半高 */
const glowAt = (tau: number): [number, number] => [FLAME_U, 1 - (FLAME_BASE_Y - 3 - 17 * growAt(tau)) / CANVAS.height]
const Z = { plate: 0, man: 0.2, lamp: 0.3, shade: 0.4, floor: 0.42, dim: 0.44, reach: 0.46, flame: 0.5, glow: 0.52 }
const FULL_BOX: Box = [0, 0, CANVAS.width, CANVAS.height]
const SH = data.shade
const FLOOR = data.floor_light
const WALL = data.wall_light
/** 12-03 按样片 v6 补的两层（草稿）：灯前地上更大的一摊暖光、上半截壁画压暗偏冷 */
const POOL = data.floor_pool
const TOP = data.top_shade
function relightLayers(T0: number): FilmLayer[] {
  const tau = (t: number) => t + T0
  return [
    plate(dir, 'plate', '殿内的地面、墙脚和壁画下摆', L.plate.file, L.plate.box as Box, Z.plate),
    plate(dir, 'man', '趴着的他', L.man.file, L.man.canvas_box as Box, Z.man),
    plate(dir, 'lamp', '油灯', L.lamp.file, L.lamp.canvas_box as Box, Z.lamp),
    {
      id: 'shade',
      name: '灯光遮片',
      kind: 'shade',
      center: () => SH.center as [number, number],
      radius: () => SH.radius,
      soft: SH.soft,
      lit: hex(SH.lit),
      dark: hex(SH.dark),
      ...at(FULL_BOX, Z.shade),
    },
    {
      id: 'top-shade',
      name: '上半截压暗（偏冷）',
      kind: 'shade',
      motionLabel: '不动',
      center: () => TOP.center as [number, number],
      radius: () => TOP.radius,
      soft: TOP.soft,
      lit: hex(TOP.lit),
      dark: hex(TOP.dark),
      ...at(FULL_BOX, Z.shade + 0.01),
    },
    {
      id: 'floor-light',
      name: '地上的暖光',
      kind: 'light',
      color: hex(FLOOR.color),
      motionLabel: '跟着灯亮起来',
      lights: FLOOR.at.map((p) => ({ at: p as [number, number], radius: FLOOR.radius, strength: (t: number) => FLOOR.strength * bright(tau(t)) })),
      ...at(FULL_BOX, Z.floor),
    },
    {
      id: 'wall-light',
      name: '灯后面墙上的暖光',
      kind: 'light',
      color: hex(WALL.color),
      motionLabel: '跟着灯亮起来',
      lights: WALL.at.map((p) => ({ at: p as [number, number], radius: WALL.radius, strength: (t: number) => WALL.strength * bright(tau(t)) })),
      ...at(FULL_BOX, Z.floor + 0.01),
    },
    {
      id: 'floor-pool',
      name: '灯前地上一大摊暖光',
      kind: 'light',
      color: hex(POOL.color),
      motionLabel: '跟着灯亮起来',
      lights: POOL.at.map((p) => ({ at: p as [number, number], radius: POOL.radius, strength: (t: number) => POOL.strength * bright(tau(t)) })),
      ...at(FULL_BOX, Z.floor + 0.015),
    },
    {
      id: 'dim',
      name: '压暗遮片（全黑亮起来）',
      kind: 'shade',
      center: () => [0.5, 0.5],
      radius: () => 0.5,
      soft: 0.2,
      lit: '#000000',
      dark: '#000000',
      motionLabel: '88.3–90.2 秒撤掉',
      motion: (t) => ({ opacity: 1 - bright(tau(t)) }),
      ...at(FULL_BOX, Z.dim),
    },
    {
      id: 'reach',
      name: '亮开的遮片（从灯芯往外）',
      kind: 'shade',
      center: () => FLAME_UV,
      radius: (t) => keyframes(REACH, tau(t))[0],
      soft: 0.3,
      lit: '#ffffff',
      dark: '#000000',
      motionLabel: '88.4 秒起从灯芯往外亮开，89.9 秒起撤掉',
      motion: (t) => ({ opacity: 1 - Math.min(1, Math.max(0, (tau(t) - 2.8) / 0.5)) }),
      ...at(FULL_BOX, Z.reach),
    },
    {
      id: 'flame',
      name: '火苗（逐格画）',
      kind: 'sequence',
      frames: frameUrls(dir, FL.dir, FL.count),
      fps: FL.fps,
      start: FL.start_ref - T38 - T0,
      motionLabel: '87.85 秒一粒火星，88.4–89.15 秒长成一朵',
      motion: (t) => ({ opacity: tau(t) < FL.start_ref - T38 ? 0 : 1 }),
      ...at(FL.box as Box, Z.flame),
    },
    {
      id: 'flame-glow',
      name: '火苗的光',
      kind: 'light',
      color: '#ffb048',
      motionLabel: '跟着火苗长大',
      lights: [
        { at: (t) => glowAt(tau(t)), radius: 0.008, strength: (t) => { const g = growAt(tau(t)); return g > 0 ? 0.35 * (0.35 + 0.65 * g) : 0 } },
        { at: (t) => glowAt(tau(t)), radius: 0.035, strength: (t) => 0.07 * growAt(tau(t)) },
      ],
      ...at(FULL_BOX, Z.glow),
    },
  ]
}
/** 拆解视图：两镜共用一套画片，用同一个视角，第 38 镜接第 39 镜时拆解视图不跳。
 *  层距放大 30 倍：近景时摄影机离墙只有约 26 厘米，放大太多（原来 100 倍）各层会跑到摄影机后面去 */
const SPREAD = 30
const BREAKDOWN = { position: [120, 25, 110] as [number, number, number], target: [18, -14, 6] as [number, number, number] }
/** 放大层距按第 39 镜最后一格（全景）的机位缩放，第 38 镜也用它 */
const SPREAD_REF = camAt(1.25 + 129 / 24)
export const s38Dark: FilmShot = {
  id: 's38-dark',
  number: 38,
  name: '全黑，灯芯亮起',
  note: '全黑里亮起一粒火星，灯慢慢隐约看得见。和第 39 镜同一套画片，摄影机停在油灯近景；压暗遮片盖住一切，只有火苗在遮片前面。',
  ref: { start: 87.125, end: 88.375 },
  frames: 30,
  camera: (k) => camAt(k / 24),
  spread: SPREAD,
  spreadRef: SPREAD_REF,
  breakdownView: BREAKDOWN,
  layers: relightLayers(0),
}
export const s39Relight: FilmShot = {
  id: 's39-relight',
  number: 39,
  name: '灯亮，往后拉出他趴着',
  note:
    '火苗长成一朵，光从灯芯往外亮开；摄影机从油灯近景往后拉，露出伸着的手、趴在地上的他和身后的壁画下摆。' +
    '灯光遮片和地上的暖光按样片拟合，遮片、暖光、火苗分层叠上去。',
  ref: { start: 88.375, end: 93.783 },
  frames: 130,
  camera: (k) => camAt(k / 24 + 1.25),
  spread: SPREAD,
  spreadRef: SPREAD_REF,
  breakdownView: BREAKDOWN,
  layers: relightLayers(1.25),
}
