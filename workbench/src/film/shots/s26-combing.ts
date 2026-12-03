// 第 26 镜 · 帷幕里梳头（样片 1:07.083–1:08.208，1.1 秒）。
// 红色帷幕里，侍女给背对着的含光梳头，梳子从头顶一路梳到背下面；右边一位捧着金发簪。固定机位。
// 层：红帷幕（去掉人物的空板）→ 四个人（生成视频抠出来的逐格画）。
import data from '../data/s26-combing.json'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, type Box } from './kit'
const dir = dirOf('s26-combing')
const L = data.layers
const PV = L['people-video']
export const s26Combing: FilmShot = {
  id: 's26-combing',
  number: 26,
  name: '帷幕里梳头',
  note: '固定机位。红帷幕是去掉人物的空板；四个人是 AI 生成的视频，按品红底抠出来逐格换，侍女拿梳子从头顶梳到背下面。',
  ref: { start: 1610 / 24, end: 1637 / 24 },
  frames: 27,
  camera: () => FULL,
  layers: [
    plate(dir, 'bg', '红帷幕（去掉人物）', 'background-matched-sr-v2.webp', L.bg.box as Box, 0),
    {
      // 11-30 起四个人是生成的视频（首尾帧），按品红抠图，12 帧/秒逐格换（视频加快 1.2 倍，约 0.9 秒梳到背下面）。
      // 原来整格加梳子两档换图的做法不用了
      id: 'people',
      name: '梳头的四个人（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（视频抠出来的）',
      frames: frameUrls(dir, 'people-matched-sr-v2', PV.frames),
      fps: PV.fps,
      start: 0,
      ...at(PV.box as Box, 0.5),
    },
  ],
  // 12-03 鹿鹿让按色差报告修：这一镜比样片 v6 淡（红帐子不够红）。各通道比例和偏移是拿整镜每一格和样片逐格拟合的
  // （本地拟合记录），平均色差从约 6.9 降到 0.5。草稿，待确认。
  grade: {
    matrix: [1.1043, 0, 0, -0.0191, 0, 1.039, 0, 0.0093, 0, 0, 1.1053, -0.0429],
  },
}
