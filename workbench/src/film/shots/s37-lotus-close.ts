import data from '../data/s37-lotus-close-plates.json'
import type { FilmShot } from '../types'
import { FULL, after, at, dirOf, exposedSequence, plate, type Box } from './kit'

const dir = dirOf('s37-lotus-close')
const fullBox: Box = [0, 0, 2560, 1440]

export const s37LotusClose: FilmShot = {
  id: 's37-lotus-close', number: 37, name: '莲花合上',
  note: '花心里的山水沉下去。两侧外瓣先收，前瓣合住花苞，重墨外轮廓隐入黑场。',
  ref: { start: 2051 / 24, end: 2091 / 24 }, frames: 40,
  camera: () => FULL,
  // 12-03 鹿鹿看整片 v20 时说“36/37也一起做了吧”（720p 视频层被拉大 1.5 倍）：花瓣、山水和暗墙换成 AI 放大模型放大到画面像素大小、再把颜色拉回原样的版本，原来是同名不带 -sr-v2 的目录和文件
  layers: [
    plate(dir, 'wall', '暗墙与花托', 'wall-and-stem-sr-v2.webp', fullBox, 0),
    exposedSequence(dir, 'rear', '后排水粉花瓣', data.rear, 3, 'rear-sr-v2'),
    exposedSequence(dir, 'outer', '向内收的两侧外瓣', data.outer, 5, 'outer-sr-v2'),
    exposedSequence(dir, 'inner', '花心里的内瓣', data.inner, 7, 'inner-sr-v2'),
    exposedSequence(dir, 'world', '沉入花心的山水', data.world, 9, 'world-sr-v2'),
    exposedSequence(dir, 'front', '合拢的前瓣', data.front, 11, 'front-sr-v2'),
    { id: 'black', name: '黑场遮片', kind: 'color', color: '#000000', ...at(fullBox, 13),
      motion: (t) => ({ opacity: Math.max(1 - after(t, 0, 0.08), after(t, 1.3, 0.4)) }) },
  ],
}
