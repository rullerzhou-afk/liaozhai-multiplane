// 第 15 镜 · 莲花开、花心长出世界（样片 0:34.000–0:39.917，5.9 秒）。接第 14 镜她笑，接第 16 镜卷云合拢。
// 摄影机从壁画上她拈着的莲花一路往里推：灯光的暗圈撤掉，她的脸淡去，半开的莲花开成一整朵，
// 花心里长出青绿的山水世界，墙的土黄换成暖杏色，最后推到第 16 镜底图那一格。
//
// v2（2026-12-01）：花瓣不再是两张对不上的贴图叠化，
// 而是 13 片矢量纸片，每片各自绕花托张开，外排先开、里排后开。开之前（前 1 秒）用的还是壁画上原来那朵的贴图，
// 1.0 秒换成纸片；起始姿态的七片是脚本对着壁画那朵搜出来的（不一致像素 0.95%）。
// 山水从前排三片花瓣后面长上来，只在“花杯”（最外侧两片后排花瓣之间）里露出来。
// v1（两张贴图叠化）留在本地记录里。
//
// 画布：壁画特写那一张（2560×1440）。盛开以后的东西（山水、第 16 镜底图、后半段的取景）沿用 v1 按样片量的位置，
// 整体挪 OFF，让花托留在壁画那根花茎上不动。
import data from '../data/s15-lotus-world.json'
import { cameraForView, keyframes, smooth, clamp } from '../geometry'
import type { FilmLayer, FilmShot } from '../types'
import { CANVAS, after, at, dirOf, hex, type Box } from './kit'
import { outlineBox, petalFromPolar, petalOutline, petalPolar, type PetalNow, type PetalPose } from './petals'
const dir = dirOf('s15-lotus-world')
const L = data.layers
const OFF: [number, number] = [9, 45]
const moved = (b: number[]): Box => [b[0] + OFF[0], b[1] + OFF[1], b[2] + OFF[0], b[3] + OFF[1]]
const lerp = (a: number, b: number, u: number) => a + (b - a) * u

// ---- 摄影机：取景中心和宽。前两秒在壁画上，后面按样片逐段量的放大倍数推进 ----
type View = [number, number, number]
/** 朝一个固定点推：取景中心跟着宽度按比例往那一点收 */
const toward = (from: View, to: View, w: number): [number, number] => {
  const r = to[2] / from[2]
  const px = (to[0] - from[0] * r) / (1 - r)
  const py = (to[1] - from[1] * r) / (1 - r)
  const k = w / from[2]
  return [px + (from[0] - px) * k, py + (from[1] - py) * k]
}
const V0 = data.view0 as View
const V1: View = [1439, 636, 1790]
const V36: View = [1375.6 + OFF[0], 505 + OFF[1], 1790]
const V379: View = [1357.9 + OFF[0], 415.4 + OFF[1], 1307.4]
const V3975: View = [1360.4 + OFF[0], 364.3 + OFF[1], 893.7]
/** 样片逐段量的放大倍数（每段约 0.245 秒），累乘后按两头的取景归一 */
const seg = (t0: number, t1: number, steps: number[], from: View, to: View) => {
  const cum: number[] = []
  steps.reduce((a, s) => (cum.push(a * s), a * s), 1)
  const total = Math.log(cum[cum.length - 1])
  const ratio = Math.log(from[2] / to[2])
  return cum.map((c, i) => {
    const t = t0 + ((t1 - t0) * (i + 1)) / steps.length
    const w = from[2] * Math.exp((-ratio * Math.log(c)) / total)
    const [x, y] = toward(from, to, w)
    return { t, v: [x, y, Math.log(w)] }
  })
}
/** 39.75 秒以后照第 16 镜：每 0.25 秒放大 6%，画面每 0.25 秒往下走第 16 镜画布的 16 像素 */
const after3975 = (t: number) => {
  const u = (t - 5.75) / 0.25
  return { t, v: [V3975[0], V3975[1] - ((16 * V3975[2]) / 2560) * u, Math.log(V3975[2] / Math.pow(1.06, u))] }
}
const KEYS = [
  { t: 0, v: [V0[0], V0[1], Math.log(V0[2])] },
  { t: 1.0, v: [V1[0], V1[1], Math.log(V1[2])] },
  { t: 2.0, v: [V36[0], V36[1], Math.log(V36[2])] },
  ...seg(2.0, 3.9, [1.06, 1.075, 1.08, 1.06, 1.035, 1.04, 1.04, 1.045], V36, V379),
  ...seg(3.9, 5.75, [1.045, 1.045, 1.05, 1.045, 1.06, 1.06, 1.06], V379, V3975),
  after3975(5.917),
  after3975(6.1),
]
const camAt = (t: number) => {
  const [x, y, lw] = keyframes(KEYS, t)
  return cameraForView(CANVAS, x, y, Math.exp(lw))
}

// ---- 花瓣 ----
// 一片花瓣七个数：花根 (bx,by)、花尖 (tx,ty)、从花根往花尖看左右两边的半宽 wl、wr、整片往左弯多少 bend；
// 后面可以再跟三个调胖瘦的数（最宽处靠花根多近 a1、花尖一段从哪里开始收 a2、收得多尖 k2），不写就是 0.08、0.72、0.9。
// 四个姿态：A 壁画上半开的样子；B 开了（样片 2.0 秒，目视）；C 山水长全（样片 3.9 秒，目视）；D 接第 16 镜。
// A 里看得见的七片是 fit_mural_petals.py 对着壁画那朵搜出来的；D 的 B3、B4、B2 是 fit_handoff_petals.py 对着第 16 镜底图搜出来的。
// A 里看不见的那六片缩在前面花瓣的背后，开的时候从后面长出来。
// 画的先后就是下面的顺序：后排 → 中排 → 外排 →（山水）→ 前排三片。
type Pose = PetalPose
interface Petal { id: string; name: string; front?: boolean; delay: number; A: Pose; B: Pose; C: Pose; D: Pose }
const RND = [0.15, 0.8, 1.2]
const LEAF = [0.25, 0.76, 1.0]
const PETALS: Petal[] = [
  { id: 'B3', name: '后排花瓣 · 左外', delay: 0.1,
    A: [1318, 795, 1150, 480, 70, 95, 0], B: [1340, 810, 1069, 243, 95, 95, 0, ...RND], C: [1335, 815, 1066, 245, 110, 110, 0, ...RND], D: [1325, 825, 1022, 256, 159, 140, 0, 0.145, 0.8, 1.12] },
  { id: 'B4', name: '后排花瓣 · 右外', delay: 0.1,
    A: [1432, 790, 1580, 450, 95, 60, 0], B: [1428, 810, 1754, 233, 95, 95, 0, ...RND], C: [1433, 815, 1674, 225, 110, 110, 0, ...RND], D: [1443, 825, 1719, 229.5, 140, 190, -1, 0.155, 0.8, 1.2] },
  { id: 'B1', name: '后排花瓣 · 左内', delay: 0.16,
    A: [1340, 800, 1270, 470, 80, 80, 0], B: [1350, 800, 1187, 220, 95, 95, 0, ...RND], C: [1350, 805, 1210, 222, 100, 100, 0, ...RND], D: [1350, 810, 1206, 214, 110, 110, 0, ...RND] },
  { id: 'B2', name: '后排花瓣 · 右内', delay: 0.16,
    A: [1420, 800, 1450, 460, 80, 80, 0], B: [1418, 800, 1621, 208, 95, 95, 0, ...RND], C: [1418, 805, 1544, 200, 100, 100, 0, ...RND], D: [1418, 810, 1554.5, 198.5, 128, 66, -8, 0.4, 0.8, 1.2] },
  { id: 'B0', name: '后排花瓣 · 正中', delay: 0.22,
    A: [1392, 815, 1357, 400, 125, 123, 0, 0.13, 0.74, 0.8], B: [1384, 800, 1381, 195, 130, 130, 0, ...RND], C: [1384, 800, 1384, 175, 135, 135, 0, ...RND], D: [1384, 800, 1384, 170, 140, 140, 0, ...RND] },
  { id: 'M1', name: '中排花瓣 · 左', delay: 0.05,
    A: [1314, 792, 1115, 422, 97, 133, 0, 0.08, 0.72, 0.9], B: [1330, 820, 939, 325, 100, 100, 0, ...RND], C: [1325, 825, 914, 340, 105, 105, 0, ...RND], D: [1300, 850, 905, 350, 120, 120, 0, ...RND] },
  { id: 'M2', name: '中排花瓣 · 右', delay: 0.05,
    A: [1434, 784, 1613, 392.8, 137, 87, -8, 0.12, 0.72, 0.9], B: [1438, 820, 1839, 318, 100, 100, 0, ...RND], C: [1443, 825, 1849, 340, 105, 105, 0, ...RND], D: [1468, 850, 1865, 345, 120, 120, 0, ...RND] },
  { id: 'O1', name: '外排花瓣 · 左上', delay: 0,
    A: [1324, 810, 986.2, 532, 95, 96, 0, 0, 0.72, 0.9], B: [1340, 830, 831, 465, 90, 80, 0, ...LEAF], C: [1335, 835, 821, 505, 95, 85, 0, ...LEAF], D: [1325, 845, 800, 530, 100, 90, 0, ...LEAF] },
  { id: 'O2', name: '外排花瓣 · 右上', delay: 0,
    A: [1430, 794, 1751.5, 470.5, 98, 105, 0, 0.12, 0.72, 0.9], B: [1428, 830, 1907, 405, 80, 90, 0, ...LEAF], C: [1433, 835, 1954, 510, 85, 95, 0, ...LEAF], D: [1443, 845, 1975, 535, 90, 100, 0, ...LEAF] },
  { id: 'O3', name: '外排花瓣 · 左下', delay: 0,
    A: [1319, 834, 916, 664, 106, 56, 12, 0.4, 0.76, 1.02], B: [1370, 850, 821, 693, 90, 50, 25, ...LEAF], C: [1370, 855, 834, 755, 90, 50, 25, ...LEAF], D: [1370, 860, 820, 780, 95, 55, 25, ...LEAF] },
  { id: 'O4', name: '外排花瓣 · 右下', delay: 0,
    A: [1372, 814, 1858.8, 580, 71, 117, -28, 0.4, 0.76, 0.9], B: [1400, 850, 1929, 690, 50, 90, -25, ...LEAF], C: [1400, 855, 1894, 745, 50, 90, -25, ...LEAF], D: [1400, 860, 1910, 770, 55, 95, -25, ...LEAF] },
  { id: 'F1', name: '前排花瓣 · 左', front: true, delay: 0.18,
    A: [1390, 823, 1352, 400, 138, 136, 0, 0.13, 0.74, 0.8], B: [1340, 830, 1204, 320, 115, 115, 0, ...RND], C: [1310, 845, 1074, 430, 112, 92, 0, ...RND], D: [1060, 900, 964, 554, 95, 95, 0, ...RND] },
  { id: 'F2', name: '前排花瓣 · 右', front: true, delay: 0.18,
    A: [1394, 823, 1362, 400, 138, 136, 0, 0.13, 0.74, 0.8], B: [1428, 830, 1599, 323, 115, 115, 0, ...RND], C: [1458, 845, 1699, 430, 92, 112, 0, ...RND], D: [1735, 900, 1779, 554, 88, 88, 0, ...RND] },
  { id: 'F0', name: '前排花瓣 · 正中', front: true, delay: 0.25,
    A: [1392, 823, 1355, 342, 168, 166, 0, 0.13, 0.74, 0.8], B: [1384, 835, 1384, 357, 185, 185, 0, ...RND], C: [1384, 835, 1384, 590, 200, 200, 0, ...RND], D: [1384, 860, 1384, 668, 235, 235, 0, ...RND] },
]
const T_OPEN = 1.0
const OPEN_DUR = 0.9
const T_C = 3.9
const T_D = 5.3
const petalKeys = new Map(
  PETALS.map((p) => {
    const t0 = T_OPEN + p.delay
    const times = [t0, t0 + OPEN_DUR, T_C, T_D]
    return [p.id, [p.A, p.B, p.C, p.D].map((pose, i) => ({ t: times[i], v: petalPolar(pose) }))]
  }),
)
const petalAt = (id: string, t: number): PetalNow => petalFromPolar(keyframes(petalKeys.get(id)!, t))
const SHOT_END = 142 / 24
/** 一片花瓣整镜里到过的范围（它那张纸片的大小） */
const petalBox = (id: string): Box => outlineBox((t) => petalOutline(petalAt(id, t)), 0, SHOT_END)

// ---- 画法 ----
// 开的时候画法不变：壁画那朵的粗褐线、灰粉平涂、整张纸纹（鹿鹿 12-01：开的时候线和颜色不能突变）。
// 开完以后才跟着后面的变化慢慢走：线随摄影机推近一点点收细（2.2–5.3 秒），粉色跟着墙色换暖杏色一起变亮（3.6–5.4 秒），
// 为的是接上第 16 镜底图上细线、亮粉的花瓣。
const mix3 = (a: number[], b: number[], u: number) => hex(a.map((c, i) => lerp(c, b[i], u)))
const lineU = (t: number) => smooth((t - 2.2) / 3.1)
const warmU = (t: number) => after(t, 3.6, 1.8)
const GRAIN_BOX: Box = [640, -140, 2120, 1340]
const petalLook = {
  color: (t: number) => mix3([213, 147, 158], [252, 171, 181], warmU(t)),
  stroke: (t: number) => ({ color: mix3([58, 34, 20], [150, 50, 66], lineU(t)), width: lerp(8.5, 2.6, lineU(t)) }),
  map: dir('paper-grain.webp'),
  mapMode: 'grain' as const,
  mapBox: () => GRAIN_BOX,
  mapOpacity: (t: number) => lerp(1, 0.6, warmU(t)),
}

// ---- 山水 ----
// world-full-v2.webp 是 本地脚本补全的山水（原来的抠图底边不齐、没到画面底）。
// 从前排花瓣后面长上来（绕花托里的一点放大）。只在“花杯”里露出来，免得长大时从前排花瓣两侧漏出去：
// 花杯 = 最外侧两片后排花瓣（B3、B4）和它们之间的整块，再从两个花尖往上、往外敞开到画面外（山尖和卷云可以高过花瓣）。
const WORLD_BOX: Box = [1015.25, 148.66, 1752.92, 729.93]
const GROW = { start: 1.95, dur: 1.85, from: 0.36, anchor: [1384, 770] }
const growS = (t: number) => lerp(GROW.from, 1, smooth((t - GROW.start) / GROW.dur))
const cupOutline = (t: number): number[][] => {
  const l = petalAt('B3', t)
  const r = petalAt('B4', t)
  return [
    petalOutline(l),
    petalOutline(r),
    [l.bx, l.by, l.tx, l.ty, l.tx - 500, -400, r.tx + 500, -400, r.tx, r.ty, r.bx, r.by],
  ]
}

// ---- 层 ----
const STEP = 0.002 // 都几乎贴在墙上（摄影机一路推近，层距大了各层会错开），拆解视图里放大层距
let zi = 0
const nextZ = () => zi++ * STEP
const card = (id: string, name: string, key: keyof typeof L, box: Box, extra: Partial<FilmLayer> = {}): FilmLayer => {
  const l = L[key] as { file: string }
  return { id, name, kind: 'plate', url: dir(l.file), ...at(box, nextZ()), ...extra } as FilmLayer
}
const petalLayer = (p: Petal): FilmLayer => {
  const box = petalBox(p.id)
  return {
    id: 'petal-' + p.id.toLowerCase(),
    name: p.name,
    kind: 'shape',
    box,
    outline: (t) => [petalOutline(petalAt(p.id, t))],
    ...petalLook,
    motionLabel: `${(T_OPEN + p.delay).toFixed(2)} 秒起绕花托张开`,
    motion: (t) => ({ opacity: t >= T_OPEN ? 1 : 0 }),
    ...at(box, nextZ()),
  }
}
const SH = data.shade
const wbox = (key: keyof typeof L) => ((L[key] as { w_box?: number[] | null; box: number[] }).w_box ?? (L[key] as { box: number[] }).box) as Box

const layers: FilmLayer[] = [
  card('wall', '壁画上的墙和她的脸', 'wall', wbox('wall')),
  card('face-cover', '盖住她的脸的空墙', 'face-cover', wbox('face-cover'), {
    motionLabel: '0.9 秒起淡入（她的脸淡去）',
    motion: (t) => ({ opacity: after(t, 0.9, 0.7) }),
  }),
  {
    id: 'apricot',
    name: '暖杏色的底',
    kind: 'color',
    color: hex(data.apricot),
    motionLabel: '3.6–5.4 秒淡入',
    motion: (t) => ({ opacity: after(t, 3.6, 1.8) }),
    ...at([-400, -400, CANVAS.width + 400, CANVAS.height + 400], nextZ()),
  },
  card('lotus-stem', '壁画上的花茎和手', 'lotus-stem', wbox('lotus-stem')),
  card('lotus-head', '壁画上半开的莲花（开之前）', 'lotus-head', wbox('lotus-head'), {
    motionLabel: '1.0 秒换成 13 片纸片',
    motion: (t) => ({ opacity: t < T_OPEN ? 1 : 0 }),
  }),
  ...PETALS.filter((p) => !p.front).map(petalLayer),
  {
    id: 'world',
    name: '花心里的山水世界',
    kind: 'shape',
    box: [0, -400, CANVAS.width, CANVAS.height],
    outline: cupOutline,
    map: dir('world-full-v2.webp'),
    mapMode: 'picture',
    mapBox: (t) => {
      const s = growS(t)
      const [ax, ay] = GROW.anchor
      return [ax + (WORLD_BOX[0] - ax) * s, ay + (WORLD_BOX[1] - ay) * s, ax + (WORLD_BOX[2] - ax) * s, ay + (WORLD_BOX[3] - ay) * s]
    },
    kindLabel: '画片（花杯当取景框）',
    motionLabel: '1.95 秒起从前排花瓣后面长上来',
    motion: (t) => ({ opacity: t >= GROW.start ? 1 : 0 }),
    ...at([0, -400, CANVAS.width, CANVAS.height], nextZ()),
  },
  ...PETALS.filter((p) => p.front).map(petalLayer),
  card('s16-handoff', '第 16 镜的底图', 's16-handoff', moved(wbox('s16-handoff')), {
    motionLabel: '5.3 秒起叠化，接第 16 镜',
    motion: (t) => ({ opacity: after(t, 5.3, 0.45) }),
  }),
  {
    id: 'dim',
    name: '压暗遮片（墙色）',
    kind: 'shade',
    center: () => [0.5, 0.5],
    radius: () => 0.5,
    soft: 0.2,
    lit: hex(data.dim),
    dark: hex(data.dim),
    motionLabel: '3.6–5.4 秒撤掉',
    motion: (t) => ({ opacity: 1 - after(t, 3.6, 1.8) }),
    ...at([-400, -400, CANVAS.width + 400, CANVAS.height + 400], nextZ()),
  },
  {
    id: 'shade',
    name: '灯光遮片',
    kind: 'shade',
    center: () => SH.center as [number, number],
    radius: () => SH.radius,
    soft: SH.soft,
    lit: hex(SH.lit),
    dark: hex(SH.dark),
    motionLabel: '贴在墙上、铺满开头的取景；0–2 秒撤掉',
    motion: (t) => ({ opacity: 1 - clamp(t / 2.0, 0, 1) }),
    ...at([V0[0] - V0[2] / 2, V0[1] - (V0[2] * 9) / 32, V0[0] + V0[2] / 2, V0[1] + (V0[2] * 9) / 32], nextZ()),
  },
]

export const s15LotusWorld: FilmShot = {
  id: 's15-lotus-world',
  number: 15,
  name: '莲花开，花心长出世界',
  note:
    '摄影机从壁画上她拈着的莲花往里推。灯光遮片慢慢撤掉，她的脸淡去；莲花是 13 片矢量纸片，各自绕花托张开，外排先开、里排后开；' +
    '山水世界从前排三片花瓣后面长上来；墙的土黄换成暖杏色（一张均匀的乘色遮片撤掉、杏色底淡入），最后叠化到第 16 镜的底图。',
  ref: { start: 34.0, end: 39.917 },
  frames: 142,
  camera: (k) => camAt(k / 24),
  spread: 600,
  breakdownView: { position: [160, 50, 150], target: [0, 10, 10] },
  layers,
}
