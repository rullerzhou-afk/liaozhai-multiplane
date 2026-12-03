// 第 31 镜 · 使者仰拍，低头往下盯（样片 0:73.125–0:75.458，56 格）。
// 仰拍：金甲使者先抬着头往右上看，然后慢慢低下头、狠狠地往下盯；镜头同时往前推一点，背后是屋檐、梁和乌云。
// 照多层摄影台推镜头的做法：远处的屋檐推得慢（放大 1.05、往上挪一点），近处的他推得快（推近和低头都在首尾帧生成的视频里，按品红抠图逐格换）。
// 样片里背景在推的时候换了角度，平的画片对不上，所以背景只取开头那一格。
import data from '../data/s31-messenger.json'
import type { FilmLayer, FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, shift, type Box } from './kit'
import { smooth } from '../geometry'
const dir = dirOf('s31-messenger')
const L = data.layers
const MV = L['man-video']
const PP = data.plate_push
const T_END = (data.frames - 1) / 24
const Z = { plate: 0, man: 30 }
export const s31Messenger: FilmShot = {
  id: 's31-messenger',
  number: 31,
  name: '使者仰拍，低头往下盯',
  note: '仰拍金甲使者慢慢低下头往下盯。镜头往前推：后面的屋檐和乌云推得慢，前面的他推得快；他是 AI 生成的首尾帧视频，按品红底抠出来逐格换。',
  ref: { start: 73.125, end: 75.458 },
  frames: data.frames,
  camera: () => FULL,
  breakdownView: { position: [170, 60, 190], target: [0, 0, 30] },
  layers: [
    plate(dir, 'plate', '屋檐、梁和乌云', L.plate.file, L.plate.canvas_box as Box, Z.plate, {
      motion: (t: number) => {
        const u = smooth(Math.min(1, t / T_END))
        return { ...shift(0, PP.dy_end * u, Z.plate), scale: 1 + (PP.scale_end - 1) * u }
      },
      motionLabel: `慢慢推近到 ${PP.scale_end} 倍`,
    }),
    {
      id: 'man',
      name: '金甲使者（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（低头、推近都在视频里）',
      frames: frameUrls(dir, MV.dir, MV.frames),
      fps: MV.fps,
      start: 0,
      ...at(MV.box as Box, Z.man),
    } as FilmLayer,
  ],
}
