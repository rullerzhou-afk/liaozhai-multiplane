// 第 9 镜 · 他仰脸（样片 0:21.292–0:23.583，2.3 秒）。
// 近景：他捧着灯仰头看壁画，嘴慢慢张开。摄影机很慢地推近一点。
// 层：深蓝的底 → 他（生成视频抠出来的逐格画）→ 灯光遮片（只照亮脸和胸口，跟着火苗轻轻起伏）→ 火苗的光（加色）→ 灯盏 → 火苗。
import data from '../data/s09-looks-up.json'
import { smooth } from '../geometry'
import type { FilmShot } from '../types'
import { CANVAS, FULL, at, dirOf, frameUrls, hex, plate, smoothSeries, uvIn, type Box } from './kit'
const dir = dirOf('s09-looks-up')
const L = data.layers
const S = data.shade
const MV = L['man-video']
const Z = { back: 0, man: 10, shade: 14, light: 15, lamp: 20, flame: 20.2 }
const FRAMES = 55
const f = L.flame
const height = smoothSeries(f.heights, f.fps)
const whole: Box = [0, 0, CANVAS.width, CANVAS.height]
export const s09LooksUp: FilmShot = {
  id: 's09-looks-up',
  number: 9,
  name: '他仰脸',
  note: '近景，他捧着灯仰头看壁画，嘴慢慢张开。人物是 AI 生成的视频，按品红底抠出来逐格换（12 帧/秒）。脸和胸口被灯照亮，头顶和两肩暗下去，用一张灯光遮片做。',
  ref: { start: 21.292, end: 23.583 },
  frames: FRAMES,
  camera: (k) => {
    const s = smooth(k / (FRAMES - 1))
    return { ...FULL, z: FULL.z * (1 - 0.006 * s) }
  },
  layers: [
    plate(dir, 'back', '深蓝的底', L.back.file, L.back.box as Box, Z.back),
    {
      // 11-30 起人物是生成的视频（只给首帧），按品红抠图，12 帧/秒逐格换；原来闭嘴、张嘴两张纸片不用了
      id: 'man',
      name: '他（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（视频抠出来的）',
      frames: frameUrls(dir, MV.dir, MV.frames),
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
      // 样片里火苗周围的衣领被照得更亮一点；亮度跟着火苗高矮慢慢起伏（同第 4 镜，约正负一成）
      id: 'glow',
      name: '火苗的光',
      kind: 'light',
      motionLabel: '随火苗慢慢起伏',
      color: '#ffb44a',
      lights: [
        { at: uvIn(whole, f.base[0], f.base[1] - 60), radius: 70 / CANVAS.height, strength: (t) => 0.22 * (1 + 1.5 * (height(t) - 1)) },
        { at: uvIn(whole, f.base[0], f.base[1] - 60), radius: 220 / CANVAS.height, strength: (t) => 0.07 * (1 + 1.5 * (height(t) - 1)) },
      ],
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
