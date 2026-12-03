// 第 44 镜 · 他震惊（样片 1:45.750–1:48.917，3.2 秒）。
// 近景，固定机位：他看着盘了发的壁画，从平静变成震惊；右下角是他捧着的灯，灯周围一圈暖光。
// 层：深蓝的底 → 他（生成视频抠出来的逐格画）→ 灯光遮片（脸靠灯的一侧亮）→ 灯的光晕（加色，随火苗起伏）→ 灯盏 → 火苗。
import data from '../data/s44-stunned.json'
import type { FilmShot } from '../types'
import { CANVAS, FULL, at, dirOf, frameUrls, hex, plate, smoothSeries, type Box } from './kit'
const dir = dirOf('s44-stunned')
const L = data.layers
const S = data.shade
const MV = L['man-video']
const G = data.glow // 拟合出来的强度直接用偏亮（光晕发灰发褐），用八成
const Z = { back: 0, man: 10, shade: 14, light: 15, lamp: 20, flame: 20.2 }
const f = L.flame
const height = smoothSeries(f.heights, f.fps)
const whole: Box = [0, 0, CANVAS.width, CANVAS.height]
export const s44Stunned: FilmShot = {
  id: 's44-stunned',
  number: 44,
  name: '他震惊',
  note: '近景，固定机位。他看着盘了发的壁画，从平静变成震惊：人物是 AI 生成的视频，按品红底抠出来逐格换（12 帧/秒）。灯是第 12 镜那盏灯缩到一半，周围的暖光是加色的一层，随火苗起伏。',
  ref: { start: 105.75, end: 108.917 },
  frames: 76,
  camera: () => FULL,
  layers: [
    plate(dir, 'back', '深蓝的底', L.back.file, L.back.box as Box, Z.back),
    {
      // 11-30 起人物是生成的视频（只给首帧），按品红抠图，12 帧/秒逐格换；原来平静、震惊两张纸片不用了
      id: 'man',
      name: '他（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（视频抠出来的）',
      // Drawing 11 matches the supplied still. The sequence holds its last drawing while the lamp keeps moving.
      frames: frameUrls(dir, MV.dir, 12),
      fps: MV.fps,
      start: 0,
      ...at(MV.box as Box, Z.man),
    },
    {
      id: 'shade',
      name: '灯光遮片',
      kind: 'shade',
      motionLabel: '亮圈跟着火苗轻轻起伏',
      center: () => S.center as [number, number],
      radius: (t) => S.radius * (1 + 0.3 * (height(t) - 1)),
      soft: S.soft,
      lit: hex(S.lit),
      dark: hex(S.dark),
      ...at(whole, Z.shade),
    },
    {
      id: 'glow',
      name: '灯的光晕',
      kind: 'light',
      motionLabel: '随火苗慢慢起伏',
      color: hex(G.color),
      lights: [{ at: G.center as [number, number], radius: G.radius, strength: (t) => 0.8 * G.strength * (1 + 1.5 * (height(t) - 1)) }],
      ...at(whole, Z.light),
    },
    plate(dir, 'lamp', '灯盏', L.lamp.file, L.lamp.canvas_box as Box, Z.lamp),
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
