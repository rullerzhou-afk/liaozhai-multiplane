// 第 50 镜 · 黑场和字卡（样片 2:09.600–2:18.530，8.93 秒）。
// 黑底，标题“幻由人生”和英文副题一起淡入，两秒后最下面一行小字淡入，最后一起淡出。时间按样片逐格量的。
// 字是思源宋体排的纸片（脚本排好存成透明图），不是生图。
import data from '../data/s50-title.json'
import { smooth } from '../geometry'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, plate, type Box } from './kit'

const dir = dirOf('s50-title')
const L = data.layers
const fade = (t: number, inAt: number, inDur: number) => smooth((t - inAt) / inDur) * (1 - smooth((t - 7.7) / 0.85))

export const s50Title: FilmShot = {
  id: 's50-title',
  number: 50,
  name: '黑场和字卡',
  note: '黑底上淡入标题、英文副题和一行小字，最后一起淡出。字是用思源宋体排好的纸片。',
  ref: { start: 129.6, end: 138.53 },
  frames: 214,
  camera: () => FULL,
  breakdownView: { position: [60, 25, 150], target: [0, 0, 10] },
  layers: [
    { id: 'black', name: '黑底', kind: 'color', color: '#000000', ...at([0, 0, 2560, 1440], 0) },
    plate(dir, 'title', '标题“幻由人生”', L.title.file, L.title.box as Box, 2, { motionLabel: '淡入淡出', motion: (t) => ({ opacity: fade(t, 0.2, 0.15) }) }),
    plate(dir, 'subtitle', '英文副题', L.subtitle.file, L.subtitle.box as Box, 2, { motionLabel: '淡入淡出', motion: (t) => ({ opacity: fade(t, 0.2, 0.15) }) }),
    plate(dir, 'note', '最下面一行小字', L.note.file, L.note.box as Box, 2, { motionLabel: '淡入淡出', motion: (t) => ({ opacity: fade(t, 1.95, 0.85) }) }),
  ],
}
