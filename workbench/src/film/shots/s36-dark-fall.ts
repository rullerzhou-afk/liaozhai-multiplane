import data from '../data/s36-dark-fall-plates.json'
import type { FilmShot } from '../types'
import { FULL, dirOf, exposedSequence, plate, type Box } from './kit'

const dir = dirOf('s36-dark-fall')
const fullBox: Box = [0, 0, 2560, 1440]

export const s36DarkFall: FilmShot = {
  id: 's36-dark-fall', number: 36, name: '黑里坠落',
  note: '斜光里，书生仰身往下坠。三片墙皮各自翻转，袖口和衣摆朝上漂。',
  ref: { start: 1967 / 24, end: 2051 / 24 }, frames: 84,
  camera: () => FULL,
  // 12-03 鹿鹿看整片 v20 时说“36/37也一起做了吧”（720p 视频层被拉大 1.5 倍）：书生和墙皮换成 AI 放大模型放大到画面像素大小、再把颜色拉回原样的版本，原来是同名不带 -sr-v2 的目录
  layers: [
    plate(dir, 'wall', '暗处的底片', 'dark-plate.webp', fullBox, 0),
    plate(dir, 'light', '斜照下来的光', 'diagonal-light.webp', fullBox, 2),
    exposedSequence(dir, 'large', '大片墙皮', data.large, 4, 'large-sr-v2'),
    exposedSequence(dir, 'near', '翻转的碎片', data.near, 6, 'near-sr-v2'),
    exposedSequence(dir, 'far', '远处的碎片', data.far, 8, 'far-sr-v2'),
    exposedSequence(dir, 'falling', '悬坠的书生', data.falling, 12, 'falling-sr-v2'),
  ],
}
