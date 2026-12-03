import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls } from './kit'

/** 松手和进帐在确认剪辑里都是连同场景拍成的一层，全片按相同的格数放映。 */
function paintedShot(id: string, number: number, name: string, note: string, first: number, end: number): FilmShot {
  const frames = end - first
  return {
    id, number, name, note, frames, ref: { start: first / 24, end: end / 24 }, camera: () => FULL,
    layers: [{
      // 12-03 鹿鹿说人物太糊：换成 AI 放大模型放大到画面像素大小、再把颜色拉回原样的版本，原来是 painted-scene
      id: 'scene', name: '人物与场景合拍', kind: 'sequence', frames: frameUrls(dirOf(id), 'painted-scene-sr-v2', frames),
      fps: 24, start: 0, ...at([0, 0, 2560, 1440], 0),
    }],
  }
}

export const s24HandRelease = paintedShot('s24-hand-release', 24, '松手',
  '黄衣同伴牵着含光往右走。含光回头，与书生松开了手。', 1555, 1577)
export const s25EnterCurtain = paintedShot('s25-enter-curtain', 25, '走进红帷幕',
  '含光跟着同伴走进红帷幕，脚步接着松手一镜，帘后切到梳头。', 1577, 1610)
