// 第 21 镜 · 回眸，花瓣飞过（样片 0:53.917–0:56.292，57 格）。接第 20 镜飞天远景，接第 22 镜云里嵌戏。
// 12-01 起从第 20 镜后半段的回眸近景开始（原来只有花瓣盖满的 3 格，鹿鹿说单看太奇怪）：他的手臂从左下角伸进来握着她的手，
// 她往右前方飞，侧脸闭眼，然后回头看他、笑；55.6 秒起四片莲花瓣从右往左贴着镜头飞过，最大的一片把画面整个盖住，镜头在它底下换到第 22 镜。
// 两个人是首尾帧生成的视频（品红底抠图，12 帧/秒逐格换）。花瓣照本地转场样片的参数逐格算
// （这一镜第 k 格是它的第 k − 18 格）。固定机位。
import data from '../data/s21-petals.json'
import type { FilmLayer, FilmShot } from '../types'
import { CANVAS, FULL, at, dirOf, frameUrls, plate, shift, type Box } from './kit'
const dir = dirOf('s21-petals')
const L = data.layers as unknown as Record<string, { file: string; size: number[] }>
const FV = data.layers['figures-video']
const S = data.v5_scale
/** 越靠后飞过的花瓣越大、越靠近镜头；两个人在天和花瓣之间 */
const Z: Record<string, number> = { sky: 0, figures: 10, 'petal-3': 20, 'petal-1': 30, 'petal-5': 42, 'petal-6': 56 }
const petal = (p: (typeof data.petals)[number]): FilmLayer => {
  const size = L[p.id].size
  const h = p.height * S
  const w = (h * size[0]) / size[1]
  const z = Z[p.id]
  return {
    id: p.id,
    name: `花瓣（${p.id.slice(-1)}）`,
    kind: 'plate',
    url: dir(L[p.id].file),
    motionLabel: `每格往左 ${Math.round(p.vx * S)} 像素、转 ${p.spin} 度`,
    motion: (t) => {
      // v5 的画面是 1920×1080：花瓣中心 x = 960 − vx·dt、y = y_center + vy·dt，乘 S 换到 2560 画布上
      const dt = data.v5_first_frame + t * 24 - p.t_center
      const xv = 960 - p.vx * dt
      const x = xv * S
      const y = (p.y_center + p.vy * dt) * S
      // 还没飞到画面右边以前不显示（不然拆解视图里会看到它们远远地停在画外）
      const opacity = xv - p.height < 1920 ? 1 : 0
      return { ...shift(x - CANVAS.width / 2, y - CANVAS.height / 2, z), rot: p.angle0 + p.spin * dt, opacity }
    },
    ...at([CANVAS.width / 2 - w / 2, CANVAS.height / 2 - h / 2, CANVAS.width / 2 + w / 2, CANVAS.height / 2 + h / 2], z),
  } as FilmLayer
}
export const s21Petals: FilmShot = {
  id: 's21-petals',
  number: 21,
  name: '回眸，花瓣飞过',
  note: '他握着她的手飞，她侧脸闭眼，然后回头看他、笑；两个人是 AI 生成的视频（首尾帧），按品红底抠出来逐格换。快结束时四片莲花瓣从右往左贴着镜头飞过，最大的一片把画面整个盖住，镜头在它底下换到第 22 镜。花瓣按远近摆在不同深度，越大的越近。',
  ref: { start: 1294 / 24, end: 1351 / 24 },
  frames: 57,
  camera: () => FULL,
  breakdownView: { position: [170, 60, 190], target: [0, 0, 30] },
  layers: [
    plate(dir, 'sky', '天和海（去掉了两个人）', 'sky-mineral-v2.webp', [0, 0, 2560, 1440], Z.sky),
    {
      id: 'figures',
      name: '两个人（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（视频抠出来的）',
      frames: frameUrls(dir, FV.dir, FV.frames),
      fps: FV.fps,
      start: 0,
      ...at(FV.box as Box, Z.figures),
    },
    ...data.petals.map(petal),
  ],
}
