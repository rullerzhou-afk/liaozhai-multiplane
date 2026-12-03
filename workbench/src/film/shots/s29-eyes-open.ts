// 第 29 镜 · 她睁眼（样片 1:10.917–1:11.833，0.9 秒）。
// 含光眼睛的大特写，固定机位：闭着眼，0.2 秒睁开，眉毛跟着往上挑。
// 层：她的脸（睁眼，眉毛和金饰挖掉补上皮肤）→ 闭眼（只有两只眼睛那一块，睁眼时拿掉）→ 眉毛 → 额间金饰。
// 样片量的：睁眼时鼻梁那条线不动，眉毛往上约 66 像素（画布），金饰往上约 26，眉毛还多挑一点再落回来。
import data from '../data/s29-eyes-open.json'
import { smooth } from '../geometry'
import type { FilmShot } from '../types'
import { FULL, after, dirOf, plate, shift, type Box } from './kit'
const dir = dirOf('s29-eyes-open')
const L = data.layers
const OPEN = 0.2 // 样片 0.16 秒还闭着，0.27 秒已经睁开
/** 眉毛比睁眼定下来时低多少像素（画布）：闭眼时 66，0.15–0.33 秒挑到比定下来还高 10，0.5 秒落回 */
const browDrop = (t: number) =>
  t < 0.33 ? 66 - 76 * smooth((t - 0.15) / 0.18) : -10 * (1 - smooth((t - 0.33) / 0.17))
const ornDrop = (t: number) => 26 * (1 - smooth((t - 0.15) / 0.2))
export const s29EyesOpen: FilmShot = {
  id: 's29-eyes-open',
  number: 29,
  name: '她睁眼',
  note: '含光眼睛的大特写，固定机位。闭眼是另一张小纸片，只有两只眼睛那一块，盖在睁眼的脸上，0.2 秒拿掉。眉毛和额间金饰各是一张小纸片，睁眼时往上挑。',
  ref: { start: 70.917, end: 71.833 },
  frames: 22,
  camera: () => FULL,
  layers: [
    plate(dir, 'face', '她的脸（睁眼）', L.face.file, L.face.box as Box, 0),
    plate(dir, 'eyes-shut', '闭眼', L['eyes-shut'].file, L['eyes-shut'].box as Box, 0.3, {
      motionLabel: `${OPEN} 秒拿掉`,
      motion: (t) => ({ opacity: 1 - after(t, OPEN) }),
    }),
    plate(dir, 'brows', '眉毛', L.brows.file, L.brows.box as Box, 0.5, {
      motionLabel: '睁眼时往上挑',
      motion: (t) => shift(0, browDrop(t), 0.5),
    }),
    plate(dir, 'ornament', '额间金饰', L.ornament.file, L.ornament.box as Box, 0.6, {
      motionLabel: '睁眼时往上一点',
      motion: (t) => shift(0, ornDrop(t), 0.6),
    }),
  ],
}
