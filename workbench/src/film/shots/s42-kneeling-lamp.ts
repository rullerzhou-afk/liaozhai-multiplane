import data from '../data/s42-kneeling-lamp.json'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, type Box } from './kit'

const dir = dirOf('s42-kneeling-lamp')

export const s42KneelingLamp: FilmShot = {
  id: 's42-kneeling-lamp',
  number: 42,
  name: '跪着端起陶灯',
  note: '书生左掌撑地，右手向前握住灯柱，端灯到胸前。地上的暖光跟着收近，灯光照到袖口和脸上。',
  frames: data.slot[1] - data.slot[0],
  ref: { start: data.slot[0] / 24, end: data.slot[1] / 24 },
  camera: () => FULL,
  breakdownView: { position: [142, 66, 165], target: [0, -3, 7] },
  layers: [
    plate(dir, 'hall', '壁画与殿内石地', 'hall-sr-v2.webp', [0, 0, 2560, 1440], 0),
    {
      id: 'lamplight', name: '随灯移动的暖光与投影', kind: 'sequence', frames: frameUrls(dir, 'lamplight', data.count),
      fps: 12, start: 0, ...at(data.spill as Box, 2),
    },
    {
      id: 'scholar', name: '跪地端灯的书生', kind: 'sequence', frames: frameUrls(dir, 'scholar-sr-v2', data.count),
      fps: 12, start: 0, ...at(data.scholar as Box, 12),
    },
    {
      id: 'flame', name: '灯芯上的火苗', kind: 'sequence', frames: frameUrls(dir, 'flame', data.count),
      fps: 12, start: 0, ...at(data.flame as Box, 13),
    },
  ],
}
