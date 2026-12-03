// 第 2 镜 · 背影走向山顶寺庙（样片 0:02.0–0:07.708，137 格）。
// 样片是往上摇：开头他站在土坡上背对镜头望着山顶的寺庙，镜头慢慢往上，土坡和他从画面下边出去，最后停在山和寺庙上，左上角伸进来松枝。
// 照多层摄影台拍摇镜的做法：机位不动，各层按自己的快慢往下移，越近越快（画布像素每格：天 2.6、山 4.2、他 7.6、土坡 8.4、松枝 8.8）。
// 他比土坡慢一点、慢慢变小（1 → 0.94），看着是在往山那边走；人是生成的背影原地走视频（放慢 0.7 倍，品红底抠图，12 帧/秒）。
// 山前面叠两层半透明的薄雾，比山稍快，一层往右飘、一层往左飘，各自时浓时淡（3.2 秒、4.1 秒一次，错开）。
import data from '../data/s02-temple-walk.json'
import type { FilmLayer, FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, shift, type Box } from './kit'
const dir = dirOf('s02-temple-walk')
const L = data.layers
const V = data.speed_px_per_frame
const MV = L['man-video']
const Z = { sky: 0, mountain: 6, mistA: 9, mistB: 13, bank: 18, man: 20, pine: 34 }
const T_END = (data.frames - 1) / 24
/** 每格往下 v 画布像素 */
const down = (v: number, z: number) => (t: number) => shift(0, v * t * 24, z)
const slider = (id: string, name: string, file: string, box: Box, v: number, z: number): FilmLayer =>
  plate(dir, id, name, file, box, z, { motion: down(v, z), motionLabel: `每格往下 ${v} 像素` })
/** 山前面的薄雾：比山往下稍快一点，同时左右慢慢飘，时浓时淡（透明度在 0.3–1 倍之间按正弦慢慢变，两层周期不同、错开） */
const mist = (id: 'mist-a' | 'mist-b', name: string, z: number): FilmLayer => {
  const m = L[id]
  const [period, phase] = m.breath
  return plate(dir, id, name, m.file, m.canvas_box as Box, z, {
    motion: (t: number) => ({
      ...shift(m.drift * t * 24, m.v * t * 24, z),
      opacity: 0.65 + 0.35 * Math.cos(2 * Math.PI * (t / period + phase)),
    }),
    motionLabel: `每格往下 ${m.v} 像素、往${m.drift > 0 ? '右' : '左'}飘 ${Math.abs(m.drift)} 像素，${period} 秒一次时浓时淡`,
  })
}
export const s02TempleWalk: FilmShot = {
  id: 's02-temple-walk',
  number: 2,
  name: '背影走向山顶寺庙',
  note: '镜头往上摇：他站在土坡上背对镜头望着山顶的寺庙，土坡和他从画面下边出去，最后停在山和寺庙上，左上角伸进来松枝。机位不动，天、山、两层薄雾、土坡、他、松枝各自按不同的快慢往下移，越近越快，薄雾还左右慢慢飘、时浓时淡；他是 AI 生成的背影原地走视频，按品红底抠出来逐格换，比土坡慢一点、慢慢变小，看着在往山那边走。',
  ref: { start: 2.0, end: 7.708 },
  frames: data.frames,
  camera: () => FULL,
  breakdownView: { position: [170, 60, 190], target: [0, 0, 30] },
  layers: [
    slider('sky', '天', L.sky.file, L.sky.canvas_box as Box, V.sky, Z.sky),
    slider('mountain', '山、寺庙和雾', L.mountain.file, L.mountain.canvas_box as Box, V.mountain, Z.mountain),
    mist('mist-a', '薄雾（一）', Z.mistA),
    mist('mist-b', '薄雾（二）', Z.mistB),
    slider('bank', '土坡、草和黄花', L.bank.file, L.bank.canvas_box as Box, V.bank, Z.bank),
    {
      id: 'man',
      name: '他的背影（视频抠图）',
      kind: 'sequence',
      motionLabel: `逐格换图（原地走），每格往下 ${V.man} 像素、慢慢变小`,
      frames: frameUrls(dir, MV.dir, MV.frames),
      fps: MV.fps,
      start: 0,
      motion: (t: number) => ({ ...shift(0, V.man * t * 24, Z.man), scale: 1 - (1 - data.man_scale_end) * Math.min(1, t / T_END) }),
      ...at(MV.box as Box, Z.man),
    } as FilmLayer,
    slider('pine', '松枝', L.pine.file, L.pine.canvas_box as Box, V.pine, Z.pine),
  ],
}
