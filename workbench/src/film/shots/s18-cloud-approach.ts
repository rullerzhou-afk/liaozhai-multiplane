import data from '../data/s18-cloud-approach-plates.json'
import type { FilmShot } from '../types'
import { FULL, dirOf, exposedSequence, plate, type Box } from './kit'

const dir = dirOf('s18-cloud-approach')
const fullBox: Box = [0, 0, 2560, 1440]

export const s18CloudApproach: FilmShot = {
  id: 's18-cloud-approach', number: 18, name: '她从云里飞来',
  note: '越过书生的肩头，含光从云后飞近。她伸手的方向接下一镜两人相握的手。',
  ref: { start: 1068 / 24, end: 1108 / 24 }, frames: 40,
  camera: () => FULL,
  layers: [
    plate(dir, 'over-shoulder', '书生肩后的云景', 'over-shoulder-mineral-v2.webp', fullBox, 0),
    // 12-03 鹿鹿说人物太糊：换成 AI 放大模型放大到画面像素大小、再把颜色拉回原样的版本，原来是 flight-edge-v1
    // 12-04 她伸的手改成放平的左手（鹿鹿 12/4 确认的图做首尾帧重跑的视频），本地脚本照原来的路线摆好，
    // 同样去边、放大、校色。原来那套是 data.flight + 'flight-sr-v2'
    exposedSequence(dir, 'flight', '飞近伸手的含光', data['flight-palm'], 7, 'flight-palm-sr-v2'),
    plate(dir, 'cloud', '遮住披帛的前云', 'front-cloud-mineral-v2.webp', fullBox, 14),
  ],
}
