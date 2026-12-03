// 第 7 镜 · 举灯照壁画（样片 0:14.9–0:21.3，6.38 秒）。
// 书生举着油灯在壁画前慢慢往右移，灯光照过跪坐的仕女、捧花盘的仕女，最后往上停在含光脸上。
// 层：最远是壁画（旧墙版的清楚重画），近处一根红柱子（立在地上的一整根）开头从画面滑出去，再近是灯光遮片，最近是手和油灯。
// 手、灯和灯光都跟着摄影机走（他举着灯一起移），所以它们在画面里几乎不动，壁画和柱子以不同的速度滑过：这就是视差。
import { asset } from '../../scene/actors'
import data from '../data/s07-lamp-on-mural.json'
import flameTip from '../data/s07-moving-flame.json'
import { frameUrls } from './kit'
import { halfExtent } from '../../shots/geometry'
import { cameraForView, keyframes, smooth, type Canvas2D } from '../geometry'
import type { Vec3 } from '../../scene/types'
import type { FilmLayer, FilmShot } from '../types'

/** 壁画那一条的像素尺寸；整幅壁画按 3 米宽算，这一条是壁画里 900 像素宽的一段 */
export const MURAL_CANVAS: Canvas2D = { width: 2560, height: 1440, cmPerPx: (300 / 1232) * (900 / 2560) }
const C = MURAL_CANVAS
const FRAMES = 153
const dir = (f: string) => asset(`layers/s07-lamp-on-mural/${f}`)

// 摄影机取景（壁画那一条的像素坐标：中心 x、y，取景宽度）。按样片里几个时刻人物在画面上的位置反推，中间用平滑曲线连起来。
const KEYS = [
  { t: 0, v: [700, 1017, 900] }, // 柱子挡着右边，左边是灯照着的墙
  { t: 0.75, v: [840, 1010, 900] }, // 柱子滑走，露出跪坐仕女的脸
  { t: 1.67, v: [1300, 1040, 880] }, // 捧花盘的仕女进来
  { t: 2.75, v: [1380, 980, 860] }, // 花盘在正中，这里走得慢
  { t: 3.75, v: [1760, 960, 880] }, // 花盘到左边，含光的头发和手臂
  { t: 4.58, v: [1790, 700, 900] }, // 往上，肩上的金饰
  { t: 5.42, v: [1876, 435, 880] }, // 含光的脸
  { t: 6.38, v: [1880, 440, 850] }, // 停在含光脸上，略推近
]
const camAt = (t: number) => {
  const [cx, cy, vw] = keyframes(KEYS, t)
  return cameraForView(C, cx, cy, vw)
}
const CAM0 = camAt(0)

/** 离摄影机的距离（厘米） */
const D = { hand: 8, shade: 10, pillar: 14 }

/** 手和灯：火苗在画面里的位置（横、纵，按画面宽高的比例，纵向从上往下）。后半段灯跟着往下沉一点 */
function flameOnScreen(t: number): [number, number] {
  const k = smooth((t - 4.4) / 2)
  return [0.32 + 0.03 * k, 0.47 + 0.2 * k]
}
/** 画面上的比例位置 → 离摄影机 d 处的世界坐标 */
function screenToWorld(cam: Vec3, sx: number, sy: number, d: number) {
  const { halfWidth, halfHeight } = halfExtent(d)
  return { x: cam.x - halfWidth + sx * 2 * halfWidth, y: cam.y + halfHeight - sy * 2 * halfHeight, z: cam.z - d }
}

const hand = data.layers.hand

// 柱子：一整根，柱础落在地上（壁画下边的高度），往上高过壁画。镜头里只看得到中间一段柱身。
// 开头柱身左边缘在画面 45.5% 处，柱身宽是画面的 70%；按柱身宽度定整张的大小
const pillar = data.layers.pillar
const pillarFrame = halfExtent(D.pillar)
const columnW = pillarFrame.halfWidth * 2 * 0.7
const pillarScale = columnW / (pillar.column.right - pillar.column.left)
const pillarW = pillar.size[0] * pillarScale
const pillarH = pillar.size[1] * pillarScale
const columnCenter = (pillar.column.left + pillar.column.right) / 2
const columnX = CAM0.x - pillarFrame.halfWidth + 0.455 * pillarFrame.halfWidth * 2 + columnW / 2
const pillarX = columnX + (pillarW / 2 - columnCenter * pillarScale)
const FLOOR = (-C.height * C.cmPerPx) / 2
const pillarY = FLOOR - (pillar.size[1] - pillar.bottom) * pillarScale + pillarH / 2

// 灯光遮片：比画面大 40%，亮圈在火苗右上方。颜色按样片量的：亮处约是壁画原色的 0.85 倍、略暖，暗处偏青灰
const SHADE_OVER = 1.4
const shadeFrame = halfExtent(D.shade)

/** 同一套画片换个机位再用（第 10 镜含光脸特写用的就是这一套）时可以调的几项 */
export interface LampSetOptions {
  /** 手和灯的纸片：原图（1536×1024）的高度是画面高度的几倍。第 7 镜是 1.08，即画面高度再放大 8% */
  handSize?: number
  /** 亮圈中心相对火苗的位置（画面宽高的比例，纵向往下为正） */
  lightOffset?: [number, number]
  /** 亮圈半径和边缘过渡宽度，按画面高度算 */
  lightRadius?: number
  lightSoft?: number
  /** 亮圈里、外乘的颜色 */
  lit?: string
  dark?: string
  /** 换一张壁画（第 43 镜用盘发那一条竖的）；不写就是第 7 镜那一条 */
  mural?: { url: string; canvas: Canvas2D; name: string }
  /** 要不要那根红柱子（第 43 镜没有） */
  pillar?: boolean
  movingFlame?: boolean
}

/**
 * 这一套画片：壁画、柱子、灯光遮片、手和油灯。
 * 壁画和柱子按第 7 镜摆好不动；遮片、手和灯跟着摄影机。camAt 按秒给摄影机位置，flameOnScreen 按秒给火苗在画面上的位置。
 */
export function lampOnMuralLayers(
  camAt: (t: number) => Vec3,
  flameOnScreen: (t: number) => [number, number],
  {
    handSize = 1.08,
    lightOffset = [0.15, -0.12],
    lightRadius = 0.5,
    lightSoft = 0.4,
    lit = '#ebe0cc',
    dark = '#455473',
    mural,
    pillar: withPillar = true,
    movingFlame = false,
  }: LampSetOptions = {},
): FilmLayer[] {
  const M = mural ?? { url: asset('layers/s07-lamp-on-mural/mural-original-hands-v2.webp'), canvas: C, name: '壁画（旧墙版）' }
  // 手和灯按裁过的那一块摆
  const handScale = (halfExtent(D.hand).halfHeight * 2 * handSize) / hand.source_size[1]
  const handW = hand.size[0] * handScale
  const handH = hand.size[1] * handScale
  const flameInCard = { x: hand.flame_center[0] * handScale - handW / 2, y: handH / 2 - hand.flame_center[1] * handScale }
  const handMotion = (t: number) => {
    const [fx, fy] = flameOnScreen(t)
    const f = screenToWorld(camAt(t), fx, fy, D.hand)
    const bob = 0.04 * Math.sin((2 * Math.PI * t) / 2.3)
    return { dx: f.x - flameInCard.x, dy: f.y - flameInCard.y + bob, dz: f.z }
  }
  const layers: FilmLayer[] = [
    {
      id: 'mural',
      name: M.name,
      kind: 'plate',
      url: M.url,
      x: 0,
      y: 0,
      z: 0,
      width: M.canvas.width * M.canvas.cmPerPx,
      height: M.canvas.height * M.canvas.cmPerPx,
    },
    {
      id: 'pillar',
      name: '红柱子',
      kind: 'plate',
      url: dir(pillar.file),
      x: pillarX,
      y: pillarY,
      z: CAM0.z - D.pillar,
      width: pillarW,
      height: pillarH,
    },
    {
      id: 'shade',
      name: '灯光遮片',
      kind: 'shade',
      x: 0,
      y: 0,
      z: 0,
      width: shadeFrame.halfWidth * 2 * SHADE_OVER,
      height: shadeFrame.halfHeight * 2 * SHADE_OVER,
      motion: (t) => {
        const c = camAt(t)
        return { dx: c.x, dy: c.y, dz: c.z - D.shade }
      },
      center: (t) => {
        const [fx, fy] = flameOnScreen(t)
        const sx = fx + lightOffset[0]
        const sy = fy + lightOffset[1]
        return [0.5 + (sx - 0.5) / SHADE_OVER, 0.5 - (sy - 0.5) / SHADE_OVER]
      },
      // 光圈随火苗轻轻起伏
      radius: (t) => (lightRadius / SHADE_OVER) * (1 + 0.025 * Math.sin(2 * Math.PI * 1.3 * t) + 0.015 * Math.sin(2 * Math.PI * 3.1 * t + 1)),
      soft: lightSoft / SHADE_OVER,
      lit,
      dark,
    },
    {
      id: 'hand',
      name: '手和油灯',
      kind: 'plate',
      url: dir(movingFlame ? flameTip.hand : hand.file),
      x: 0,
      y: 0,
      z: 0,
      width: handW,
      height: handH,
      motion: handMotion,
    },
  ]
  if (movingFlame) {
    const [left, top, right, bottom] = flameTip.box
    layers.push({
      id: 'flame', name: '火苗', kind: 'sequence', frames: frameUrls(dir, flameTip.dir, flameTip.frames),
      fps: flameTip.fps, start: 0, motion: handMotion,
      x: (left + right) / 2 * handScale - handW / 2, y: handH / 2 - (top + bottom) / 2 * handScale, z: 0,
      width: (right - left) * handScale, height: (bottom - top) * handScale,
    })
  }
  return withPillar ? layers : layers.filter((l) => l.id !== 'pillar')
}

export const s07LampOnMural: FilmShot = {
  id: 's07-lamp-on-mural',
  number: 7,
  name: '举灯照壁画',
  note: '书生举着油灯在壁画前往右移，灯光照过仕女们，最后往上停在含光脸上。手、灯和灯光跟着摄影机走，壁画和近处的柱子以不同速度滑过。',
  ref: { start: 14.9, end: 21.28 },
  frames: FRAMES,
  camera: (f) => camAt(f / 24),
  // 从左前方看：整根柱子立在地上、在摄影机和壁画之间
  breakdownView: { position: [-250, 45, 150], target: [-20, -10, 25] },
  layers: lampOnMuralLayers(camAt, flameOnScreen, { movingFlame: true }),
}
