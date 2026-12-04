// 第 19 镜 · 两只手握住（样片 0:46.167–0:47.833，1.7 秒）。
// 画中世界，固定机位：她的手从右上伸进来，他的手从左下伸上去，0.9 秒握住。
// 层：天和右上角的卷云 → 她的手臂 → 他的手臂 → 握在一起的两只手（握住时换上，前两张拿掉）。
// 两只手臂整张挪进来（路线按样片里手镯、指尖的位置逐段量的），手臂往画外接长过，挪的时候不露裁口。
import data from '../data/s19-hands.json'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, type Box } from './kit'
const dir = dirOf('s19-hands')
const L = data.layers
// 12-04 她的手改成放平的左手（鹿鹿 12/4 确认的首尾帧重跑的视频），抠图照原来的取法存成 hands-palm-video；原来那套是 L['hands-video']
const HV = L['hands-palm-video']
const Z = { sky: 0, her: 10, his: 11, clasped: 12 }
export const s19Hands: FilmShot = {
  id: 's19-hands',
  number: 19,
  name: '两只手握住',
  note: '画中世界，固定机位。两只手是 AI 生成的视频（首尾帧），按品红底抠出来逐格换：她的手从右上、他的手从左下伸过来，约 0.9 秒握住。',
  ref: { start: 1108 / 24, end: 1148 / 24 },
  frames: 40,
  camera: () => FULL,
  layers: [
    plate(dir, 'sky', '天和卷云', 'sky-mineral-v2.webp', L.sky.canvas_box as Box, Z.sky),
    {
      // 11-30 起两只手是生成的视频（首尾帧），按品红抠图，12 帧/秒逐格换（视频加快 1.6 倍，约 0.9 秒握住）。
      // 原来她的手臂、他的手臂整张挪进来再换成握住那张的做法不用了
      id: 'hands',
      name: '两只手（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（视频抠出来的）',
      frames: frameUrls(dir, HV.dir, HV.frames),
      fps: HV.fps,
      start: 0,
      ...at(HV.box as Box, Z.her),
    },
  ],
}
