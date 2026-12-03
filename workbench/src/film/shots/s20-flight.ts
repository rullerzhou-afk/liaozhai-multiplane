import data from '../data/s20-flight.json'
import { cameraForView, clamp, placeBox } from '../geometry'
import type { FilmShot } from '../types'
import { dirOf, type Box } from './kit'

const canvas = { width: 1920, height: 1770, cmPerPx: 0.08 }
const dir = dirOf('s20-flight')
type Exposure = (typeof data.frames)[number]
const box = (x: number, y: number, w: number, h: number): Box => [x, y, x + w, y + h]
const exposure = (frame: number) => data.frames[clamp(Math.round(frame), 0, data.frames.length - 1)]
function camera({ camera: [x, y, w, h] }: Exposure) {
  return cameraForView(canvas, x + w / 2, y + h / 2, w)
}

// 按剪辑选中的同一格摆摄影机和各张景片。画框来自原合成，深度用厘米。
function movingCard(z: number, bounds: (row: Exposure) => Box) {
  const place = (row: Exposure) => placeBox(canvas, bounds(row), z, camera(row))
  const first = place(exposure(0))
  return {
    ...first,
    motion: (t: number) => {
      const p = place(exposure(t * 24))
      return { dx: p.x - first.x, dy: p.y - first.y, scale: p.width / first.width }
    },
  }
}

export const s20Flight: FilmShot = {
  id: 's20-flight',
  number: 20,
  name: '双人飞天',
  note: '两人牵着手穿过卷云，在莲池上空转身。含光领着书生向前飞，镜头跟上去，近处的莲花随之前推放大。',
  ref: { start: data.slot[0] / 24, end: data.slot[1] / 24 },
  frames: data.frames.length,
  camera: (f) => camera(exposure(f)),
  breakdownView: { position: [155, 58, 175], target: [0, 0, 10] },
  layers: [
    { id: 'sky-lake', name: '云天与远处的莲池', kind: 'plate', url: dir('sky-lake-mineral-v2.webp'),
      ...placeBox(canvas, box(0, 0, canvas.width, canvas.height), 0, camera(exposure(0))) },
    { id: 'crossing-cloud', name: '掠过的青色卷云', kind: 'plate', url: dir('crossing-cloud-mineral-v2.webp'),
      ...movingCard(7, ({ cloud: [x, y] }) => box(x, y, 1920 * 1.2, 1080 * 1.16)) },
    { id: 'couple', name: '牵手飞舞的两个人', kind: 'sequence', fps: 24, start: 0,
      // 12-03 鹿鹿说人物太糊：换成 AI 放大模型放大到画面像素大小、再把颜色拉回原样的版本，原来是 couple-v3
      frames: data.frames.map((_, i) => dir('couple-v3-sr-v2/' + String(i).padStart(3, '0') + '.webp')),
      ...movingCard(14, ({ camera: [x, y, w, h] }) => {
        const [l, t, r, b] = data.actorCrop
        return [x + w * l / 1280, y + h * t / 720, x + w * r / 1280, y + h * b / 720]
      }) },
    { id: 'near-lotus', name: '近处的莲花与荷叶', kind: 'plate', url: dir('near-lotus-mineral-v2.webp'),
      ...movingCard(21, ({ camera: [x, y, w], lotus: [l, t, nearWidth] }) => {
        const ratio = w / nearWidth
        return box(x - l * ratio, y - t * ratio, 1920 * ratio, 1080 * ratio)
      }) },
  ],
}
