// 第 3 镜 · 殿门打开（样片 0:07.708–0:10.250，2.54 秒）。
// 固定机位。夜里的大殿，正中四扇木格门，中间两扇朝殿内转开，门外是暖色的天光，门口站着书生的剪影，
// 光从门里照到地上，中间被他挡出一条影子。
// 层（从远到近）：天光 → 剪影 → 殿内墙（门洞挖空）→ 地上的光带（逐格换图）→ 两扇门（各带一张“照亮”的叠片和一条门板厚度）。
// 门扇按门轴真的转：轴在门扇外侧，开到约 112°，转过 90° 以后看到的是门的外面（同一张画的背面）。
// 素材由本地拆层脚本生成：殿内是用 AI 生图照样片重画的，再按样片调过色；门扇从同一张里裁出来，关着时和墙严丝合缝。
import { asset } from '../../scene/actors'
import data from '../data/s03-doors.json'
import { cameraForView, keyframes, placeBox, smooth, type Canvas2D } from '../geometry'
import type { FilmLayer, FilmShot } from '../types'

/** 2560×1440 的画布按 128 厘米宽摆，门扇约 13 厘米宽 */
const C: Canvas2D = { width: 2560, height: 1440, cmPerPx: 0.05 }
const FRAMES = 61
const dir = (f: string) => asset(`layers/s03-doors/${f}`)
type Box = [number, number, number, number]

/** 固定机位，正好拍整张画布 */
const REF = cameraForView(C, 1280, 720, 2560)

/** 深度（厘米）：天光在门外远处，书生站在门槛外，门扇比墙略靠前 */
const Z = { sky: -40, man: -12, wall: 0, strips: 0.15, leaf: 0.3 }

/**
 * 门开的角度（度）。按样片几格里门扇外沿在画面上的位置反推（这台摄影机的视角下）：
 * 0.8 秒刚开一条缝，1.0 秒约 20°，1.2 秒约 50°，1.5 秒约 70°，2.0 秒约 110°，之后停在 112°。
 */
const SWING = [
  { t: 0, v: [0] },
  { t: 0.55, v: [0] },
  { t: 0.8, v: [7] },
  { t: 1.0, v: [20] },
  { t: 1.2, v: [50] },
  { t: 1.5, v: [72] },
  { t: 2.0, v: [110] },
  { t: 2.35, v: [112] },
]
const swing = (t: number) => keyframes(SWING, t)[0]
/** 门扇朝里那面被门外的光照亮的程度：开到 60° 时照满 */
const litness = (t: number) => smooth(swing(t) / 60)

function leaf(side: 'left' | 'right'): FilmLayer[] {
  const d = data.layers[`leaf-${side}`]
  const box = d.box as Box
  const place = placeBox(C, box, Z.leaf, REF)
  const s = place.width / ((box[2] - box[0]) * C.cmPerPx)
  const left = side === 'left'
  // 左扇轴在左边、外沿朝 +x；转向摄影机（+z）时左扇是负的 yaw，右扇是正的
  const sign = left ? -1 : 1
  const pivot = { x: place.x + (left ? -1 : 1) * (place.width / 2), z: Z.leaf }
  const yaw = (t: number) => sign * swing(t)
  const name = left ? '左扇门' : '右扇门'
  const edgeW = data.layers['leaf-edge'].size[0] * C.cmPerPx * s
  return [
    { id: `leaf-${side}`, name, kind: 'plate', url: dir(d.file), ...place, pivot, twoSided: true, motionLabel: '绕门轴转开', motion: (t) => ({ yaw: yaw(t) }) },
    {
      id: `leaf-${side}-lit`,
      name: `${name}（照亮）`,
      kind: 'plate',
      url: dir(d.lit),
      ...place,
      pivot,
      twoSided: true,
      motionLabel: '随门开渐显',
      motion: (t) => ({ yaw: yaw(t), opacity: litness(t) }),
    },
    {
      id: `leaf-${side}-edge`,
      name: `${name}的厚度`,
      kind: 'plate',
      url: dir(data.layers['leaf-edge'].file),
      // 外沿那一条，和门扇垂直，往门外那一侧长出门板的厚度
      x: place.x + (left ? 1 : -1) * (place.width / 2),
      y: place.y,
      z: Z.leaf - edgeW / 2,
      width: edgeW,
      height: place.height,
      yaw0: left ? 90 : -90,
      pivot,
      twoSided: true,
      motionLabel: '绕门轴转开',
      motion: (t) => ({ yaw: yaw(t) }),
    },
  ]
}

const strips = data.layers.strips
const stripFrames = Array.from({ length: strips.frames }, (_, i) => dir(`${strips.dir}/${String(i).padStart(2, '0')}.webp`))

export const s03Doors: FilmShot = {
  id: 's03-doors',
  number: 3,
  name: '殿门打开',
  note: '固定机位。中间两扇门绕门轴朝殿内转开，门外是天光和书生的剪影，地上的光带逐格画出来、随门越开越宽。',
  ref: { start: 7.708, end: 10.25 },
  frames: FRAMES,
  camera: () => REF,
  // 从右前上方看：透过门洞看得到后面的剪影和天光，转开的门扇伸向摄影机
  breakdownView: { position: [95, 55, 190], target: [5, -3, 20] },
  layers: [
    { id: 'sky', name: '门外的天光', kind: 'plate', url: dir(data.layers.sky.file), ...placeBox(C, data.layers.sky.box as Box, Z.sky, REF) },
    { id: 'man', name: '书生的剪影', kind: 'plate', url: dir(data.layers.man.file), ...placeBox(C, data.layers.man.canvas_box as Box, Z.man, REF) },
    { id: 'wall', name: '殿内墙（门洞挖空）', kind: 'plate', url: dir(data.layers.wall.file), ...placeBox(C, data.layers.wall.box as Box, Z.wall, REF) },
    {
      id: 'strips',
      name: '地上的光带',
      kind: 'sequence',
      frames: stripFrames,
      fps: strips.fps,
      start: strips.start,
      ...placeBox(C, strips.box as Box, Z.strips, REF),
    },
    ...leaf('left'),
    ...leaf('right'),
  ],
}
