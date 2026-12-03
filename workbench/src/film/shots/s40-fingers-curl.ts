import data from '../data/s40-fingers-curl.json'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, type Box } from './kit'

const dir = dirOf('s40-fingers-curl')
const frames = data.slot[1] - data.slot[0]

export const s40FingersCurl: FilmShot = {
  id: 's40-fingers-curl',
  number: 40,
  name: '灯旁的手指收拢',
  note: '灯在画右。书生手腕贴着石地，指尖轻动，慢慢收向掌心，指节拱起。下一镜他才撑起身。',
  frames,
  ref: { start: data.slot[0] / 24, end: data.slot[1] / 24 },
  camera: () => FULL,
  breakdownView: { position: [142, 66, 165], target: [0, -3, 7] },
  layers: [
    plate(dir, 'floor', '灯光下的石板地', 'stone-floor-sr-v2.webp', [0, 0, 2560, 1440], 0),
    plate(dir, 'lamp-shadow', '灯座投影', 'lamp-shadow.webp', data.lampShadow as Box, 1),
    {
      id: 'hand-shadow', name: '指尖下的手影', kind: 'sequence', frames: frameUrls(dir, 'hand-shadow', data.count),
      fps: 12, start: 0, ...at(data.handShadow as Box, 2),
    },
    plate(dir, 'lamp', '陶灯与灯座', 'lamp-sr-v2.webp', data.lamp as Box, 8),
    {
      id: 'hand', name: '书生慢慢收拢的手', kind: 'sequence', frames: frameUrls(dir, 'hand-sr-v2', data.count),
      fps: 12, start: 0, ...at(data.hand as Box, 15),
    },
  ],
}
