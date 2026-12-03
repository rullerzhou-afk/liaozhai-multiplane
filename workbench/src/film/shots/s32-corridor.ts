// 第 32 镜 · 长廊俯看（样片 1:15.458–1:16.583，1.1 秒）。
// 从长廊上往下看：他一个人背对着站在远处的云地上，乌云压着，近处是长廊的石栏杆。摄影机轻轻推近约 3%。
// 层：背景（乌云、水面、云地）→ 远处的他 → 近处的石栏杆。推近时近处的栏杆放大得比背景多一点，看得出前后。
import data from '../data/s32-corridor.json'
import { smooth } from '../geometry'
import type { FilmShot } from '../types'
import { FULL, dirOf, plate, type Box } from './kit'
const dir = dirOf('s32-corridor')
const L = data.layers
const Z = { plate: 0, man: 4, railing: 40 }
const FRAMES = 27
export const s32Corridor: FilmShot = {
  id: 's32-corridor',
  number: 32,
  name: '长廊俯看',
  note: '从长廊上往下看他一个人站在云地上。摄影机轻轻推近约 3%；近处的石栏杆离摄影机近，推近时放大得更多。',
  ref: { start: 75.458, end: 76.583 },
  frames: FRAMES,
  camera: (k) => ({ ...FULL, z: FULL.z * (1 - 0.03 * smooth(k / (FRAMES - 1))) }),
  layers: [
    plate(dir, 'plate', '背景', L.plate.file, L.plate.canvas_box as Box, Z.plate),
    plate(dir, 'man', '远处的他', L.man.file, L.man.canvas_box as Box, Z.man),
    plate(dir, 'railing', '石栏杆', L.railing.file, L.railing.canvas_box as Box, Z.railing),
  ],
}
