import data from '../data/s34-stumble.json'
import type { FilmShot } from '../types'
import { at, dirOf, frameUrls, FULL, shift, type Box } from './kit'

const dir = dirOf('s34-stumble')
const whole: Box = [0, 0, 1280, 720]
const frames = data.slot[1] - data.slot[0]

// 试片在 1280×720 上留了 1.2% 的震动余量。各层一起挪，鞋底和云地保持对位。
function card(box: Box, z: number) {
  const enlarged = box.map((v, i) => {
    const center = i % 2 === 0 ? 640 : 360
    return 2 * (center + (v - center) * 1.012)
  }) as Box
  return {
    ...at(enlarged, z),
    motion: (t: number) => {
      const frame = Math.min(frames - 1, Math.max(0, Math.round(t * 24)))
      const [x, y] = data.shake[frame]
      return shift(x * 2.024, y * 2.024, z)
    },
  }
}

export const s34Stumble: FilmShot = {
  id: 's34-stumble',
  number: 34,
  name: '脚下的云散开',
  note: '书生张臂想站稳。粉云从靴边退开，露出旧壁画；他一脚滑空，身子刚往后仰就切进近景。',
  frames,
  ref: { start: data.slot[0] / 24, end: data.slot[1] / 24 },
  camera: () => FULL,
  breakdownView: { position: [168, 67, 156], target: [0, 0, 10] },
  layers: [
    { id: 'mural', name: '脚下的旧壁画', kind: 'plate', url: dir('old-mural-sr-v2.webp'), ...card(whole, 0) },
    { id: 'sky', name: '乌云下的莲池', kind: 'plate', url: dir('sky-lake-sr-v2.webp'), ...card(whole, 5) },
    { id: 'ground', name: '从靴边退开的粉云', kind: 'sequence', frames: frameUrls(dir, 'ground-sr-v2', frames),
      fps: 24, start: 0, ...card(whole, 12) },
    { id: 'shadow', name: '靴底的投影', kind: 'sequence', frames: frameUrls(dir, 'shadow', data.shadowFrames),
      fps: 24, start: 0, ...card(data.shadowCrop as Box, 13) },
    { id: 'scholar', name: '踩空的书生', kind: 'sequence', frames: frameUrls(dir, 'scholar-v2-sr-v2', frames),
      fps: 24, start: 0, ...card(data.actorCrop as Box, 21) },
  ],
}
