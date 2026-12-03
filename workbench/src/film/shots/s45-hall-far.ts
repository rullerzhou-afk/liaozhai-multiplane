// 第 45 镜 · 大殿远景背影（样片 1:48.917–1:53.000，4.1 秒）。
// 出画后的大殿远景，固定机位：他举着灯背对我们站在壁画前，大殿是暗的，只有他面前一片暖光，随火苗轻轻起伏。
// 样片这一镜本来就是 11-29 用脚本叠层做的（鹿鹿定的：“我们单独自己生图，然后做出层次，自己搞光影”），这里把同一套素材搬进工作台。
// 层：空大殿底图（带壁画）→ 他的背影 → 灯光遮片（没照到的地方暗、偏蓝）→ 烛光（加色）→ 两边佛龛前的长明灯和它们的光 → 月光（加色）。
// v2 鹿鹿看了说“光源过于单一了。显得除了壁画之外，别的一片黑，看不清背后的佛堂背景”。v3：暗处提亮（遮片外圈从按样片拟合的
// #42495e 提到 #6a7594），两边供桌上的佛像前各点一盏长明灯（脚本画的小火苗加一团暖光），再从上方加一层很淡的冷色月光，照出柱子、佛龛和地面。
import data from '../data/s45-hall-far.json'
import type { FilmShot } from '../types'
import { CANVAS, FULL, at, dirOf, frameUrls, hex, plate, smoothSeries, uvIn, type Box } from './kit'
const dir = dirOf('s45-hall-far')
const L = data.layers
const S = data.shade
const G = data.glow
const Z = { plate: 0, zhu: 8, shade: 12, light: 13, altar: 14, moon: 15 }
const A = data.altar_flames
/** 暗处：按样片拟合的外圈颜色太暗，提亮一些（v3） */
const DARK = '#6a7594'
const whole: Box = [0, 0, CANVAS.width, CANVAS.height]
/** 火苗的明暗：几条不同频率的正弦叠起来，幅度约正负一成（同第 4 镜的要求：要跳，但要柔和） */
const breathe = (t: number) => 1 + 0.06 * Math.sin(2 * Math.PI * 1.3 * t) + 0.035 * Math.sin(2 * Math.PI * 2.9 * t + 1.7) + 0.02 * Math.sin(2 * Math.PI * 5.3 * t + 0.4)
export const s45HallFar: FilmShot = {
  id: 's45-hall-far',
  number: 45,
  name: '大殿远景背影',
  note: '大殿远景，固定机位。底图和背影是 11-29 脚本叠层那一版的素材；暗处用灯光遮片压暗偏蓝，他面前的暖光是加色的一层，随火苗轻轻起伏。',
  ref: { start: 108.917, end: 113.0 },
  frames: 98,
  camera: () => FULL,
  layers: [
    plate(dir, 'plate', '空大殿和壁画', L.plate.file, L.plate.canvas_box as Box, Z.plate),
    // 背影：去掉腰后两条垂带（人设板背面没有垂带，12/2 鹿鹿：“用这版吧”），
    // 再把脑后头巾补成两根带子，照紧接着的第 46 镜（12/2 鹿鹿：“用两根的吧，换进工作台”）。
    // 两次都是脚本补丁，裁切框和原来的 zhu.webp 一样，所以位置照用 data 里的。
    plate(dir, 'zhu', '他的背影（举灯）', 'zhu-two-head-tails-v1.webp', L.zhu.canvas_box as Box, Z.zhu),
    {
      id: 'shade',
      name: '灯光遮片',
      kind: 'shade',
      motionLabel: '亮圈随火苗起伏',
      center: () => S.center as [number, number],
      radius: (t) => S.radius * breathe(t),
      soft: S.soft,
      lit: hex(S.lit),
      dark: DARK,
      ...at(whole, Z.shade),
    },
    {
      id: 'glow',
      name: '烛光',
      kind: 'light',
      motionLabel: '随火苗起伏',
      color: '#ff9a50',
      lights: [
        { at: G.center as [number, number], radius: 0.05, strength: (t) => 0.35 * breathe(t) },
        { at: G.center as [number, number], radius: 0.2, strength: (t) => 0.12 * breathe(t) },
      ],
      ...at(whole, Z.light),
    },
    ...A.map((f, i) => ({
      id: `altar-flame-${i}`,
      name: i === 0 ? '左边佛前的长明灯' : '右边佛前的长明灯',
      kind: 'sequence' as const,
      motionLabel: '逐格换图',
      frames: frameUrls(dir, f.dir, f.frames),
      fps: f.fps,
      start: 0,
      ...at(f.box as Box, Z.altar),
    })),
    {
      id: 'altar-glow',
      name: '长明灯的光',
      kind: 'light',
      motionLabel: '随火苗慢慢起伏',
      color: '#ffa850',
      lights: A.flatMap((f) => {
        const h = smoothSeries(f.heights, f.fps)
        const c = uvIn(whole, f.base[0], f.base[1] - 20)
        return [
          { at: c, radius: 0.025, strength: (t: number) => 0.4 * (1 + 1.5 * (h(t) - 1)) },
          { at: c, radius: 0.13, strength: (t: number) => 0.13 * (1 + 1.5 * (h(t) - 1)) },
        ]
      }),
      ...at(whole, Z.altar + 0.1),
    },
    {
      id: 'moon',
      name: '月光',
      kind: 'light',
      kindLabel: '光（加色）',
      motionLabel: '不动',
      color: '#5f7fb8',
      lights: [
        { at: [0.12, 0.75], radius: 0.38, strength: () => 0.14 },
        { at: [0.88, 0.75], radius: 0.38, strength: () => 0.14 },
        { at: [0.5, 0.05], radius: 0.45, strength: () => 0.08 },
      ],
      ...at(whole, Z.moon),
    },
  ],
}
