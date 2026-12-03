// 第 46 镜 · 中景背影（样片 1:53.000–1:57.375，4.4 秒）。
// 出画后，壁画上的含光已经盘了发，固定机位：他举着灯背对我们站在她面前。
// 层：壁画（整格去掉他以后重画）→ 他的背影（举着灯）→ 灯光遮片（亮圈在他手里的火苗上，随火苗起伏）→ 烛光（加色）→ 火苗（脚本逐格画）。
// v1/v2 用背影画上原有的火苗，加一小团很亮的光，鹿鹿说“烛火的形态看上去像灯一样”；v3 换成逐格跳动的尖头火苗，去掉那团亮光。
import data from '../data/s46-back-mural.json'
import type { FilmShot } from '../types'
import { CANVAS, FULL, at, dirOf, frameUrls, hex, plate, smoothSeries, type Box } from './kit'
const dir = dirOf('s46-back-mural')
const L = data.layers
const S = data.shade
const Z = { plate: 0, man: 8, shade: 12, light: 13, flame: 14 }
const F = data.flame
const height = smoothSeries(F.heights, F.fps)
const whole: Box = [0, 0, CANVAS.width, CANVAS.height]
/** 光跟着火苗高矮起伏。v3 是正负一成，加上光本来就淡，鹿鹿看了说“烛光在跳动的时候，为啥没光线闪动”。
 * v4：起伏放大到约正负三成，光也亮一些；仍然按平滑过的火苗高矮走（不一格一格跳，第 4 镜说过太闪晃眼）。
 * v4 量下来灯前那一块的亮度只在 155–161 之间变，还是看不出来；v5 再放大到约正负五成 */
const breathe = (t: number) => Math.max(0.3, 1 + 5 * (height(t) - 1))
export const s46BackMural: FilmShot = {
  id: 's46-back-mural',
  number: 46,
  name: '中景背影',
  note: '出画后的中景，固定机位。壁画是去掉他以后重画的整格（含光已盘发），他是第 11 镜同一张背影放大摆上去；灯光遮片和暖光同第 11 镜。',
  ref: { start: 113.0, end: 117.375 },
  frames: 105,
  camera: () => FULL,
  layers: [
    plate(dir, 'plate', '壁画', L.plate.file, L.plate.canvas_box as Box, Z.plate),
    plate(dir, 'man', '他的背影（举灯）', L.man.file, L.man.canvas_box as Box, Z.man),
    {
      id: 'shade',
      name: '灯光遮片',
      kind: 'shade',
      motionLabel: '亮圈随火苗起伏',
      center: () => S.center as [number, number],
      radius: (t) => S.radius * (1 + 0.25 * (breathe(t) - 1)),
      soft: S.soft,
      lit: hex(S.lit),
      dark: hex(S.dark),
      ...at(whole, Z.shade),
    },
    {
      id: 'glow',
      name: '烛光',
      kind: 'light',
      motionLabel: '随火苗起伏',
      color: '#ff9a50',
      lights: [
        { at: data.glow_center as [number, number], radius: 0.05, strength: (t) => 0.18 * breathe(t) },
        { at: data.glow_center as [number, number], radius: 0.16, strength: (t) => 0.15 * breathe(t) },
      ],
      ...at(whole, Z.light),
    },
    {
      id: 'flame',
      name: '火苗',
      kind: 'sequence',
      motionLabel: '逐格换图',
      frames: frameUrls(dir, F.dir, F.frames),
      fps: F.fps,
      start: 0,
      ...at(F.box as Box, Z.flame),
    },
  ],
}
