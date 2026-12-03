// 第 30 镜 · 使者的靴子走过（样片 0:71.833–0:73.125，31 格）。
// 横着跟拍：金甲使者往左走，只看得到甲裙下摆、腿和靴子，身后拖着锁链；他在画面里不挪。
// 照多层摄影台的做法：机位不动，石台背景（乌云、石栏杆、木柱、石板地）往右移，快慢对着他落地那只靴子（每格 29.4 画布像素，比样片快，样片照这个快慢走要成慢动作）。
// 他是生成的原地走视频（首帧是在样片那一格上只换背景成品红的），放慢 0.7 倍，逐格去停帧，按品红抠图逐格换。
import data from '../data/s30-boots.json'
import type { FilmLayer, FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, shift, type Box } from './kit'
const dir = dirOf('s30-boots')
const L = data.layers
const V = data.speed_px_per_frame
const MV = L['man-video']
const Z = { plate: 0, man: 16 }
export const s30Boots: FilmShot = {
  id: 's30-boots',
  number: 30,
  name: '使者的靴子走过',
  note: '横着跟拍金甲使者往左走的靴子，身后拖着锁链。机位不动，石台背景往右移，快慢对着他落地那只靴子；他是 AI 生成的原地走视频，按品红底抠出来逐格换。',
  ref: { start: 71.833, end: 73.125 },
  frames: data.frames,
  camera: () => FULL,
  breakdownView: { position: [170, 60, 190], target: [0, 0, 30] },
  layers: [
    plate(dir, 'plate', '石台（乌云、栏杆、木柱、石板地）', L.plate.file, L.plate.canvas_box as Box, Z.plate, {
      motion: (t: number) => shift(V.terrace * t * 24, 0, Z.plate),
      motionLabel: `每格往右 ${V.terrace} 像素`,
    }),
    {
      id: 'man',
      name: '他的下半身和锁链（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（原地走）',
      frames: frameUrls(dir, MV.dir, MV.frames),
      fps: MV.fps,
      start: 0,
      ...at(MV.box as Box, Z.man),
    } as FilmLayer,
  ],
}
