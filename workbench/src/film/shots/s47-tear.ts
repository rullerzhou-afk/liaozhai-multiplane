// 第 47 镜 · 她流泪，泪落到地面（样片 1:57.375–2:05.417，8 秒；原片里后半段是第 48 镜）。
// 前半段（0–3.29 秒）：含光的脸部特写，固定机位。1.7 秒左眼下眼睑垂下一滴泪，越拉越长，3.0 秒从眼睑上断开往下掉。
// 后半段（3.29 秒起，同原片在这里切到中景）：镜头跟着往下掉的泪，沿着她的身子一路往下摇，过裙摆、壁画下沿，
// 沿墙脚继续摇到书生靴边，泪落在地上溅开，留下一小片湿印。
// 鹿鹿 11-30：“47镜的那个眼泪是对了，但是镜头没跟着身体一起往下落，落到地面上”，所以把原片第 48 镜并进这一镜。
// 特写与下摇共用盘发长壁画，泪、地面、溅开的水点和湿印各自分层。
import data from '../data/s47-tear.json'
import fall from '../data/s47-tear-fall.json'
import { halfExtent } from '../../shots/geometry'
import { cameraForView, keyframes, placeBox, type Canvas2D } from '../geometry'
import type { Vec3 } from '../../scene/types'
import type { FilmLayer, FilmShot } from '../types'
import { after, dirOf, frameUrls, type Box } from './kit'
const dir = dirOf('s47-tear')
const T = data.layers.tear
/** 样片时间 → 这一镜的秒数 */
const S0 = 117.375
const v = (sec: number) => sec - S0
/** 原片在 2:00.667 切到中景 */
const CUT = v(120.667)
/** 一长条壁画：和第 43 镜那一条同样的像素大小（整幅壁画 3 米宽、1232 像素；那一条是其中 360 像素宽的一段，放大 4 倍） */
const TALL: Canvas2D = { width: fall.tall.size[0], height: fall.tall.size[1], cmPerPx: (300 / 1232) * (360 / 1440) }
/** 同一条修过金簪的壁画。近景留全髻侧的花头，下一机位沿原画向下摇。 */
const closeView = { left: 382, top: 199, width: 740 }
const CLOSE = cameraForView(TALL, closeView.left + closeView.width / 2, closeView.top + closeView.width * 9 / 32, closeView.width)

/** 绕下眼睑摆放整叠泪片，使最后一滴落在原剪点 (604,719) / 1280×720。
 * 所有格共用这个角度，断开后留在眼睑的小水珠也始终贴着眼睑。 */
const eye = [710, 451.5]
const tearRotation = -14.54
const angle = tearRotation * Math.PI / 180
const paperScale = closeView.width / data.canvas[0] * 0.886
const [oldEyeX, oldEyeY] = T.top_v6
const [x0, y0, x1, y1] = T.box
const midX = ((x0 + x1) / 2 - 2 * oldEyeX) * paperScale
const midY = ((y0 + y1) / 2 - 2 * oldEyeY) * paperScale
const cx = eye[0] + midX * Math.cos(angle) + midY * Math.sin(angle)
const cy = eye[1] - midX * Math.sin(angle) + midY * Math.cos(angle)
const halfW = (x1 - x0) * paperScale / 2
const halfH = (y1 - y0) * paperScale / 2
const tearPlate = placeBox(TALL, [cx - halfW, cy - halfH, cx + halfW, cy + halfH], 0.2, CLOSE)

// 额纹下方的独立圆点沿用原特写的比例，取色自同一壁画上方的金色水滴。
const dot = { x: 770, y: 361, radius: 3.7 }
const dotBox: Box = [dot.x - 4.5, dot.y - 4.5, dot.x + 4.5, dot.y + 4.5]
const dotOutline = Array.from({ length: 28 }, (_, i) => {
  const angle = i * Math.PI / 14
  return [dot.x + dot.radius * Math.cos(angle), dot.y + dot.radius * Math.sin(angle)]
}).flat()
/** 摄影机在长条上的取景（中心 x、y，宽，长条像素）：样片每 1/12 秒一格边缘匹配量的，隔一格取一个 */
const TRACK = fall.track.filter((_, i) => i % 2 === 0 || i === fall.track.length - 1).map(([sec, cx, cy, vw]) => ({ t: v(sec), v: [cx, cy, vw] }))
const last = TRACK[TRACK.length - 1]
/** 落地时的取景框以壁画像素为单位。实景墙脚与壁画是同一机位下的固定布景。 */
const landing = { x: last.v[0] - 8, top: 3470, width: last.v[2] }
const landingPose = [landing.x, landing.top + landing.width * 9 / 32, landing.width]
const floor = fall.layers.floor_pan
const floorScale = landing.width / floor.sourceWidth
const left = landing.x - landing.width / 2
const floorBox: Box = [
  left - floor.side * floorScale, landing.top - floor.above * floorScale,
  left + landing.width + floor.side * floorScale, landing.top + floor.sourceHeight * floorScale,
]
// 摄影机越过裙脚时接着原来的速度走，接近靴边才减速，水花出现前停稳。
const KEYS = [...TRACK,
  { t: 146 / 24, v: [landing.x + 3, 3524, landing.width] },
  { t: 150 / 24, v: [landing.x, 3665, landing.width] },
  { t: 154 / 24, v: landingPose },
  { t: 155 / 24, v: landingPose },
]
const camTall = (t: number): Vec3 => {
  const [cx, cy, vw] = keyframes(KEYS, t)
  return cameraForView(TALL, cx, cy, vw)
}
const camAt = (t: number): Vec3 => (t < CUT ? CLOSE : camTall(t))
/** 往下掉的泪在画面上的位置（横、纵，画面宽高的比例，纵向从上往下）。按样片逐格量的：切过来时泪在她脖子那里（画面下沿），
 * 镜头往下摇得比泪掉得快，一秒左右追上，之后泪一直在画面正中略偏下 */
const DROP = [
  { t: CUT, v: [0.46, 0.93] },
  { t: v(120.7), v: [0.46, 0.9] },
  { t: v(120.867), v: [0.47, 0.73] },
  { t: v(121.033), v: [0.48, 0.65] },
  { t: v(121.2), v: [0.48, 0.58] },
  { t: v(121.533), v: [0.49, 0.56] },
  { t: v(122.9), v: [0.5, 0.52] },
  { t: v(123.23), v: [0.5, 0.52] },
  { t: v(123.48), v: [0.496, 0.54] },
  { t: v(123.65), v: [0.489, 0.60] },
  { t: v(123.79), v: [0.48, 0.71] },
]
const LAND = v(123.8)
/** 跟着摄影机的纸片：离摄影机 d 厘米，按画面上的比例位置和大小摆 */
const D = { wet: 29, drop: 28, splash: 27.9 }
function onScreen(t: number, d: number, sx: number, sy: number) {
  const c = camAt(t)
  const { halfWidth, halfHeight } = halfExtent(d)
  return { x: c.x - halfWidth + sx * 2 * halfWidth, y: c.y + halfHeight - sy * 2 * halfHeight, z: c.z - d }
}
/** 一张跟着摄影机的纸片。w、h 是在 1280×720 画面上的像素大小；anchor 是纸片上对准 (sx, sy) 的那一点（纸片像素） */
function camCard(id: string, name: string, url: string, d: number, w: number, h: number, anchor: [number, number],
  pos: (t: number) => [number, number], opacity: (t: number) => number, motionLabel: string): FilmLayer {
  const { halfWidth } = halfExtent(d)
  const k = (2 * halfWidth) / 1280
  return {
    id, name, kind: 'plate', url, motionLabel,
    x: 0, y: 0, z: 0, width: w * k, height: h * k,
    motion: (t) => {
      const [sx, sy] = pos(t)
      const p = onScreen(t, d, sx, sy)
      return { dx: p.x + (w / 2 - anchor[0]) * k, dy: p.y - (h / 2 - anchor[1]) * k, dz: p.z, opacity: opacity(t) }
    },
  }
}
const before = (t: number) => 1 - after(t, CUT)
// 12-03 按色差报告补的灯光（草稿，待鹿鹿确认）：样片 v6 特写里左上暗、右下（下巴和莲花那边）有一团暖光照上来。
// 样片先按我们的取景对齐（缩放 1.02，横移 12/192），再和工作台渲染逐格平均（屏幕颜色值）拟合，误差从 873 降到 141。
// 这团光当成照在她脸上的：切到中景、往下摇的时候，跟着她的脸在画面上往上走、变小，0.6 秒里慢慢撤掉
// （样片切过去以后光还在，摇过肩膀才没有）。两层都是跟着摄影机、盖满画面的玻璃，摆在离壁画 0.5 厘米处（泪在 0.2）。
const CW = closeView.width
const CH = (CW * 9) / 16
/** 取景（长条像素：中心 x、y，宽） */
const viewAt = (t: number) => (t < CUT ? [closeView.left + CW / 2, closeView.top + CH / 2, CW] : keyframes(KEYS, t))
/** 特写画面上的一点（0–1，原点左下）钉在长条壁画上：t 时刻它在画面上的位置，k 是相对特写的大小 */
function pinned(u: number, v: number) {
  const px = closeView.left + u * CW
  const py = closeView.top + (1 - v) * CH
  return (t: number) => {
    const [cx, cy, vw] = viewAt(t)
    return { at: [(px - cx) / vw + 0.5, 0.5 - (py - cy) / ((vw * 9) / 16)] as [number, number], k: CW / vw }
  }
}
const lampFade = (t: number) => 1 - after(t, CUT, 0.6)
/** 离壁画 z 厘米、跟着摄影机盖满画面的玻璃；摄影机拉远时跟着放大 */
function faceGlass(z: number) {
  const { halfWidth, halfHeight } = halfExtent(CLOSE.z - z)
  return {
    x: 0, y: 0, z: 0, width: halfWidth * 2, height: halfHeight * 2,
    motion: (t: number) => {
      const c = camAt(t)
      return { dx: c.x, dy: c.y, dz: z, scale: (c.z - z) / (CLOSE.z - z), opacity: lampFade(t) }
    },
  }
}
const shadeAt = pinned(0.7, 0.1)
const glowAt = pinned(0.7, 0.2)
const closeLight: FilmLayer[] = [
  {
    id: 'close-shade', name: '脸上的灯光：压暗（左上暗、偏冷）', kind: 'shade', motionLabel: '钉在她脸上，往下摇时 0.6 秒撤掉',
    center: (t) => shadeAt(t).at, radius: (t) => 0.8 * shadeAt(t).k, soft: 0.5, lit: '#ffffff', dark: '#728199',
    ...faceGlass(0.5),
  },
  {
    id: 'close-glow', name: '脸上的灯光：照上来的暖光', kind: 'light', color: '#ff8829', motionLabel: '钉在她脸上，往下摇时 0.6 秒撤掉',
    lights: [{ at: (t) => glowAt(t).at, radius: 0.26, strength: () => 0.3178 }],
    ...faceGlass(0.55),
  },
]
export const s47Tear: FilmShot = {
  id: 's47-tear',
  number: 47,
  name: '她流泪，泪落到地面',
  note: '泪从含光下眼睑垂下。镜头切到中景，跟着泪从裙脚一路向下，经过壁画下沿和墙脚。书生的袍边从左下方入画，泪落在靴前溅开，留下一小片湿印。',
  ref: { start: 117.375, end: 125.417 },
  frames: 193,
  camera: (k) => camAt(k / 24),
  // 从左前方看长壁画和下方的地面画片。泪在它们前面。
  breakdownView: { position: [-170, 40, 250], target: [0, 0, 10] },
  layers: [
    {
      id: 'tall', name: '一长条壁画（脸到裙摆、土墙）', kind: 'plate', url: dir(fall.layers.tall.file),
      x: 0, y: 0, z: 0, width: TALL.width * TALL.cmPerPx, height: TALL.height * TALL.cmPerPx,
    },
    {
      id: 'forehead-dot', name: '水滴下的金点', kind: 'shape', box: dotBox,
      ...placeBox(TALL, dotBox, 0, CLOSE),
      outline: () => [dotOutline], map: dir(fall.layers.tall.file), mapMode: 'picture',
      mapBox: () => [10, 27, TALL.width + 10, TALL.height + 27],
      stroke: () => ({ color: '#784820', width: 0.7 }),
    },
    {
      id: 'tear', name: '泪（特写，逐格画）', kind: 'sequence',
      motionLabel: '逐格换图', frames: frameUrls(dir, T.dir, T.frames), fps: T.fps, start: 0,
      ...tearPlate,
      motion: (t) => ({ rot: tearRotation, opacity: before(t) }),
    },
    ...closeLight,
    {
      id: 'floor', name: '地面（他的袍子下摆和靴子）', kind: 'plate', url: dir(floor.file),
      ...placeBox(TALL, floorBox, 0, CLOSE),
    },
    camCard('wet', '湿印', dir('wet.webp'), D.wet, fall.sprites.wet[0] * 0.75, fall.sprites.wet[1] * 0.75, [120 * 0.75, 41 * 0.75],
      () => [0.5, 0.74], (t) => after(t, LAND + 0.03, 0.06), '泪落下以后显出来'),
    // 泪的纸片按样片里泪的大小放大 1.5 倍（v10 比样片小）
    camCard('drop', '往下掉的泪', dir('drop.webp'), D.drop, fall.sprites.drop[0] * 1.5, fall.sprites.drop[1] * 1.5, [32 * 1.5, 84 * 1.5],
      (t) => keyframes(DROP, t) as [number, number], (t) => after(t, CUT) * (1 - after(t, LAND)), '跟着摄影机往下掉'),
    camCard('splash', '溅开的水点', dir('splash.webp'), D.splash, fall.sprites.splash[0], fall.sprites.splash[1], [80, 40],
      () => [0.48, 0.73], (t) => after(t, LAND) * (1 - after(t, LAND + 0.04, 0.06)), '落地那一下'),
  ],
}
