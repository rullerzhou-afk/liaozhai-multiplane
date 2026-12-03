import data from '../data/s27-sleeve-in-wind.json'
import scholar from '../data/s27-sleeve-in-wind-fast-v3.json'
import { keyframes } from '../geometry'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, shift, type Box } from './kit'

const dir = dirOf('s27-sleeve-in-wind')
const frames = data.slot[1] - data.slot[0]
// 每个位置依次为云头 x、云顶 y、柔边云影 x，在 1280×720 画幅中计量。
const wind = [
  { t: 0, v: [1295, -150, 1350] },
  { t: 6 / 24, v: [920, -123, 1090] },
  { t: 14 / 24, v: [180, -80, 390] },
  { t: 23 / 24, v: [-345, -43, -355] },
  { t: 31 / 24, v: [-421, -35, -625] },
  { t: 39 / 24, v: [-456, -33, -682] },
]

export const s27SleeveInWind: FilmShot = {
  id: 's27-sleeve-in-wind',
  number: 27,
  name: '变天，书生抬袖',
  note: '上一镜梳子落下，切到晴湖。乌云从画右越过山头，书生迎风抬袖。云影落到脸和衣襟上，下一拍切锁链。',
  frames,
  ref: { start: data.slot[0] / 24, end: data.slot[1] / 24 },
  camera: () => FULL,
  breakdownView: { position: [150, 67, 165], target: [0, 0, 12] },
  layers: [
    plate(dir, 'lake', '晴天的湖山', 'lake-sr-v2.webp', [0, 0, 2560, 1440], 0),
    plate(dir, 'storm', '压过山头的卷云', 'storm-sr-v2.webp', data.cloudBox as Box, 7, {
      motion: (t) => {
        const [x, y] = keyframes(wind, t)
        return shift(2*x, 2*y, 7)
      },
      motionLabel: '从右往左，先急后缓',
    }),
    {
      id: 'scholar', name: '抬袖挡风的书生', kind: 'sequence', frames: frameUrls(dir, scholar.layerDir, frames),
      fps: 24, start: 0, ...at(scholar.actorBox as Box, 17),
    },
    plate(dir, 'shadow', '掠过湖面和书生的云影', 'cloud-shadow.webp', [0, 0, 4320, 1440], 22, {
      motion: (t) => shift(2*keyframes(wind, t)[2], 0, 22),
      motionLabel: '迎风一侧先暗下来',
    }),
  ],
}
