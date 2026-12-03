// 第 33 镜 · 她的手推进来（样片 1:16.583–1:18.083，1.5 秒）。
// 近景，固定机位：他的肩和下巴在左边，她的手从右边伸进来按在他肩上，把他往左推出画面。
// 层：背景（乌云、水面、云地）→ 他的肩和下巴 → 她的手臂。两张都整张挪，路线按样片里手镯、肩膀外轮廓的位置逐段量的。
import data from '../data/s33-her-hand.json'
import { keyframes, smooth } from '../geometry'
import type { FilmShot } from '../types'
import { FULL, dirOf, plate, shift, type Box } from './kit'
const dir = dirOf('s33-her-hand')
const L = data.layers
const Z = { plate: 0, shoulder: 10, arm: 12 }
const CONTACT = 0.72
/** 被推以后的歪和沉：0.64 秒起，1.24 秒到最大 */
const lean = (t: number) => smooth((t - 0.64) / 0.6)
/** 她的手臂相对画好的位置（1.04 秒那一格）挪多少，画布像素 */
const ARM = [
  { t: 0, v: [2100, -240] },
  { t: 0.12, v: [1850, -220] },
  { t: 0.24, v: [1333, -187] },
  { t: 0.44, v: [1120, -160] },
  { t: 0.64, v: [533, -27] },
  { t: 0.84, v: [293, -27] },
  { t: 1.04, v: [0, -27] },
  { t: 1.24, v: [-427, 53] },
  { t: 1.44, v: [-587, 27] },
  { t: 1.5, v: [-610, 27] },
]
/** 他的肩：0.64 秒以前不动，之后被推着往左出画。
 * v2 鹿鹿看了说“感觉怪怪的……就是不自然”。v3 推测是两张纸片只是平着滑：被推的人上身会先往外歪、往下沉一点，手按上去那一下也该有点力道。
 * 所以肩膀被推时绕下边往左歪（最多 5°）、往下沉 30 像素；手按上去的那一刻（0.72 秒）摄影机轻轻一震 */
const SHOULDER = [
  { t: 0.64, v: [0, 0] },
  { t: 0.84, v: [-213, 0] },
  { t: 1.04, v: [-480, 0] },
  { t: 1.24, v: [-1173, 0] },
  { t: 1.44, v: [-1440, 0] },
  { t: 1.5, v: [-1500, 0] },
]
export const s33HerHand: FilmShot = {
  id: 's33-her-hand',
  number: 33,
  name: '她的手推进来',
  note: '近景，固定机位。她的手臂从右边整张挪进来按在他肩上，他的肩和下巴被推着往左出画。手臂往画外接长过，挪的时候不露裁口。',
  ref: { start: 76.583, end: 78.083 },
  frames: 36,
  camera: (k) => {
    const t = k / 24
    const e = Math.max(0, t - CONTACT)
    const amp = t < CONTACT ? 0 : 7 * Math.exp(-e / 0.08) * Math.sin(2 * Math.PI * 9 * e)
    return { ...FULL, x: FULL.x + amp * 0.05 * 0.4, y: FULL.y - amp * 0.05 }
  },
  layers: [
    plate(dir, 'plate', '背景', L.plate.file, L.plate.canvas_box as Box, Z.plate),
    plate(dir, 'shoulder', '他的肩和下巴', L.shoulder.overscan.file, L.shoulder.overscan.canvas_box as Box, Z.shoulder, {
      motionLabel: '被推着往左歪、出画',
      motion: (t) => {
        const [dx, dy] = keyframes(SHOULDER, t)
        return { ...shift(dx, dy + 30 * lean(t), Z.shoulder), rot: 5 * lean(t) }
      },
    }),
    plate(dir, 'arm', '她的手臂', L.arm.file, L.arm.canvas_box as Box, Z.arm, {
      motionLabel: '从右边伸进来',
      motion: (t) => {
        const [dx, dy] = keyframes(ARM, t)
        return shift(dx, dy, Z.arm)
      },
    }),
  ],
}
