// 第 23 镜 · 同伴偷笑（样片 1:02.292–1:04.792，2.5 秒）。
// 画中世界，固定机位：四位仕女躲在纱帐边偷看远处石台上依偎的两个人，捂着嘴笑起来。
// 提前十张人物画片入镜，延长笑起来之后的动作。
import data from '../data/s23-giggle.json'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, type Box } from './kit'
const dir = dirOf('s23-giggle')
const L = data.layers
const GV = L['group-video']
const Z = { plate: 0, couple: 3, maidens: 20 }
export const s23Giggle: FilmShot = {
  id: 's23-giggle',
  number: 23,
  name: '同伴偷笑',
  note: '画中世界，固定机位。四位仕女躲在纱帐边偷看远处依偎的两人，捂着嘴笑起来；仕女和纱帐都是 AI 生成的视频，按品红底抠出来逐格换。',
  ref: { start: 1495 / 24, end: 1555 / 24 },
  frames: 60,
  camera: () => FULL,
  layers: [
    plate(dir, 'plate', '背景', 'background-matched-sr-v2.webp', L.plate.canvas_box as Box, Z.plate),
    plate(dir, 'couple', '远处的两人', 'couple-matched.webp', L.couple.canvas_box as Box, Z.couple),
    {
      // 11-30 v3：纱帐和仕女合在一起生成（鹿鹿同意：手攥着纱帐，分开生成会对不上），按品红抠成一层，12 帧/秒逐格换
      id: 'group',
      name: '纱帐和仕女（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（视频抠出来的）',
      frames: frameUrls(dir, 'people-matched-sr-v2', GV.frames),
      fps: GV.fps,
      start: 0,
      ...at(GV.box as Box, Z.maidens),
    },
  ],
}
