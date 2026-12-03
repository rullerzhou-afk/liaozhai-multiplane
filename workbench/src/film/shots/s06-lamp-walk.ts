// 第 6 镜 · 侧身举灯走过，前景红柱（样片 0:13.333–0:14.917，38 格）。
// 横着跟拍：他举着灯朝右走，在画面里不挪；照多层摄影台的做法，机位不动，殿里的东西往左移，最前面一根很近的红柱移得更快，快结束时把他挡住。
// 殿内背景、供桌和蒲团、中间那根红柱都在同一片地面上，每格往左 10 画布像素（样片是 15.2，慢一点好让走路不急），他落地那只脚往后移的快慢和它一样（视频加快 1.3 倍对上）；
// 前景红柱每格 28.5。供桌上的火苗、烛光、香炉的烟都会动（借第 4 镜的火苗、照第 4 镜的做法画烟），跟着供桌移。他是生成的侧身举灯原地走视频（品红底抠图，逐格去停帧，24 帧/秒）。他脚下有一团灯照出来的暖光，跟着他不动。
import data from '../data/s06-lamp-walk.json'
import type { FilmLayer, FilmShot } from '../types'
import { asset } from '../../scene/actors'
import { CANVAS, FULL, at, dirOf, frameUrls, plate, shift, smoothSeries, type Box } from './kit'
const dir = dirOf('s06-lamp-walk')
const L = data.layers
const V = data.speed_px_per_frame
const MV = L['man-video']
const FL = data.floor_light
const Z = { plate: 0, altar: 8, candleLight: 8.1, flame: 8.15, smoke: 8.3, pillarMid: 10, light: 11, man: 14, pillarFront: 40 }
const whole: Box = [0, 0, CANVAS.width, CANVAS.height]
/** 每格往左 v 画布像素 */
const slide = (v: number, z: number) => (t: number) => shift(-v * t * 24, 0, z)
const slider = (id: string, name: string, file: string, box: Box, v: number, z: number): FilmLayer =>
  plate(dir, id, name, file, box, z, { motion: slide(v, z), motionLabel: `每格往左 ${v} 像素` })
// 供桌上的四朵火苗：借第 4 镜那四组逐格火苗（已确认），缩到这里的大小，跟着供桌往左移；
// 烛光两团（小而亮、大而淡），亮度跟着火苗高矮慢慢起伏（同第 4 镜）；香炉的烟照第 4 镜的做法逐格画，根部钉在香头上
const flames: FilmLayer[] = data.flames.map((f, i) => ({
  id: `flame-${i}`,
  name: `供桌第 ${i + 1} 支蜡烛的火苗`,
  kind: 'sequence',
  motionLabel: `逐格跳动，每格往左 ${V.hall} 像素`,
  frames: Array.from({ length: f.frames }, (_, k) => asset(`layers/${f.from}/${String(k).padStart(2, '0')}.webp`)),
  fps: f.fps,
  start: 0,
  motion: slide(V.hall, Z.flame),
  ...at(f.box as Box, Z.flame),
})) as FilmLayer[]
const candleLight: FilmLayer = {
  id: 'candle-light',
  name: '烛光',
  kind: 'light',
  motionLabel: '随火苗慢慢起伏，跟着供桌移',
  color: '#ffb44a',
  lights: data.flames.flatMap((f) => {
    const k = smoothSeries(f.heights, f.fps)
    const pos = (t: number): [number, number] => [(f.base[0] - V.hall * t * 24) / CANVAS.width, 1 - (f.base[1] - 12) / CANVAS.height]
    return [
      { at: pos, radius: 30 / CANVAS.height, strength: (t: number) => 0.3 * (1 + 1.5 * (k(t) - 1)) },
      { at: pos, radius: 120 / CANVAS.height, strength: (t: number) => 0.1 * (1 + 1.5 * (k(t) - 1)) },
    ]
  }),
  ...at(whole, Z.candleLight),
} as FilmLayer
const smoke: FilmLayer = {
  id: 'smoke',
  name: '香炉的烟',
  kind: 'sequence',
  motionLabel: `逐格换图，从香头往上飘，每格往左 ${V.hall} 像素`,
  frames: frameUrls(dir, data.smoke.dir, data.smoke.frames),
  fps: data.smoke.fps,
  start: 0,
  motion: slide(V.hall, Z.smoke),
  ...at(data.smoke.box as Box, Z.smoke),
} as FilmLayer
export const s06LampWalk: FilmShot = {
  id: 's06-lamp-walk',
  number: 6,
  name: '侧身举灯走过，前景红柱',
  note: '横着跟拍他举着灯朝右走。机位不动，殿内背景、供桌和蒲团、中间那根红柱一起往左移，最前面一根很近的红柱移得更快，快结束时把他挡住；他是 AI 生成的侧身举灯原地走视频，按品红底抠出来逐格换，脚下有一团灯光。',
  ref: { start: 13.333, end: 14.917 },
  frames: data.frames,
  camera: () => FULL,
  breakdownView: { position: [170, 60, 190], target: [0, 0, 30] },
  layers: [
    slider('plate', '殿内背景（佛像、帷幔、地面）', L.plate.file, L.plate.canvas_box as Box, V.hall, Z.plate),
    slider('altar', '供桌和蒲团', L.altar.file, L.altar.canvas_box as Box, V.hall, Z.altar),
    candleLight,
    ...flames,
    smoke,
    slider('pillar-mid', '红柱（中间）', L['pillar-mid'].file, L['pillar-mid'].canvas_box as Box, V.hall, Z.pillarMid),
    {
      id: 'floor-light',
      name: '地上的灯光',
      kind: 'light',
      motionLabel: '跟着他，不动',
      color: FL.color,
      lights: FL.centers.map((c) => ({
        at: [c[0] / CANVAS.width, 1 - c[1] / CANVAS.height] as [number, number],
        radius: FL.radius / CANVAS.height,
        strength: () => FL.strength,
      })),
      ...at(whole, Z.light),
    } as FilmLayer,
    {
      // 灯火周围被照亮一点（同第 9 镜的做法），两团：小而亮、大而淡，轻轻起伏
      id: 'lamp-light',
      name: '灯火的光',
      kind: 'light',
      motionLabel: '跟着灯，轻轻起伏',
      color: data.lamp_light.color,
      lights: [
        { at: [data.lamp_light.at[0] / CANVAS.width, 1 - data.lamp_light.at[1] / CANVAS.height], radius: 60 / CANVAS.height, strength: (t: number) => 0.22 * (1 + 0.12 * Math.sin(t * 9)) },
        { at: [data.lamp_light.at[0] / CANVAS.width, 1 - data.lamp_light.at[1] / CANVAS.height], radius: 200 / CANVAS.height, strength: (t: number) => 0.07 * (1 + 0.12 * Math.sin(t * 9 + 1)) },
      ],
      ...at(whole, Z.man + 1),
    } as FilmLayer,
    {
      id: 'man',
      name: '他举着灯（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（原地走）',
      frames: frameUrls(dir, MV.dir, MV.frames),
      fps: MV.fps,
      start: 0,
      ...at(MV.box as Box, Z.man),
    },
    slider('pillar-front', '红柱（最前面）', L['pillar-front'].file, L['pillar-front'].canvas_box as Box, V.front, Z.pillarFront),
  ],
}
