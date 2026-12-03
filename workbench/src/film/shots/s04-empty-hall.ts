// 第 4 镜 · 空殿佛像供桌（样片 0:10.250–0:11.583，1.33 秒）。
// 门开了，殿里是什么：正对着的空殿，暗处的坐佛、两边布幔、供桌上的供果和油灯、桌前三个蒲团。固定机位。
// 层（从远到近）：背景空板（坐佛、布幔、后墙和地面，供桌、蒲团、柱子都去掉后补全的）→ 两根红柱子、供桌 → 烛光 → 四朵火苗 → 香炉的烟 → 蒲团。
// 摄影机不动，各层的前后只在拆解视图里看得出来。火苗逐格换图（一拍二）轻轻地跳，烛光跟着火苗的高矮慢慢起伏；烟用位移扭曲慢慢飘。
// 素材由本地拆层脚本生成：殿内照样片重画，空板和道具都以重画的那张为准，三张用同一个调色矩阵对回样片。
import { asset } from '../../scene/actors'
import data from '../data/s04-empty-hall.json'
import { cameraForView, placeBox, type Canvas2D } from '../geometry'
import type { Vec3 } from '../../scene/types'
import type { FilmLayer, FilmShot } from '../types'

export const HALL_CANVAS: Canvas2D = { width: 2560, height: 1440, cmPerPx: 0.05 }
const C = HALL_CANVAS
const FRAMES = 32
const dir = (f: string) => asset(`layers/s04-empty-hall/${f}`)
export type Box = [number, number, number, number]
const REF = cameraForView(C, 1280, 720, 2560)

/** 深度（厘米）：柱子和供桌差不多在一排（柱础和桌脚在画面上一样高），蒲团更靠前 */
export const HALL_Z = { plate: 0, pillar: 32, altar: 30, light: 30.1, flame: 30.15, smoke: 30.3, cushions: 45 }
const L = data.layers

/** 烛光的亮度跟着火苗的高矮慢慢起伏：把每张火苗的高矮按时间平滑地连起来、再和前后两张平均，起伏约正负一成，
 *  不跟着换图一格一格地跳（第一版跟着换图跳，鹿鹿说太闪、晃眼睛） */
const glow = (i: number) => {
  const f = L.flames[i]
  const h = f.heights
  const at = (k: number) => h[Math.max(0, Math.min(h.length - 1, k))]
  // 前后各一张一起平均，再在相邻两张之间用平滑曲线过渡
  const soft = (k: number) => (at(k - 1) + 2 * at(k) + at(k + 1)) / 4
  return (t: number) => {
    const x = t * f.fps
    const k = Math.floor(x)
    const u = x - k
    const s = u * u * (3 - 2 * u)
    const hs = soft(k) * (1 - s) + soft(k + 1) * s
    return 1 + 1.5 * (hs - 1)
  }
}

/**
 * 空殿这一套画片。toCanvas 把第 4 镜画布上的框换到要用的画布上（第 4 镜原样，第 5 镜是放大两倍），
 * canvas 和 ref 是那一镜的画布和参考机位，z 是各层深度。only 不写就全要。
 */
export function emptyHallLayers({
  canvas = C,
  ref = REF,
  toCanvas = (b: Box) => b,
  z = HALL_Z,
  only,
}: {
  canvas?: Canvas2D
  ref?: Vec3
  toCanvas?: (b: Box) => Box
  z?: typeof HALL_Z
  only?: string[]
} = {}): FilmLayer[] {
  const place = (b: Box, depth: number) => placeBox(canvas, toCanvas(b), depth, ref)
  const plate = (id: Exclude<keyof typeof L, 'flames' | 'smoke'>, name: string, depth: number): FilmLayer => {
    const l = L[id]
    return { id, name, kind: 'plate', url: dir(l.file), ...place(l.box as Box, depth) }
  }
  // 火苗：每盏一组 24 张，12 帧/秒。各盏的高矮、摆动不同步
  const flames: FilmLayer[] = L.flames.map((f, i) => ({
    id: `flame-${i}`,
    name: `第 ${i + 1} 盏灯的火苗`,
    kind: 'sequence',
    motionLabel: '逐格跳动',
    frames: Array.from({ length: f.frames }, (_, k) => dir(`${f.dir}/${String(k).padStart(2, '0')}.webp`)),
    fps: f.fps,
    start: 0,
    ...place(f.box as Box, z.flame),
  }))
  // 烛光：每盏灯两团光，一小团紧贴火苗，一大团淡淡地照到桌面、供果和后面的莲座
  const LIGHT_BOX: Box = [380, 420, 2180, 1260]
  const toCard = (x: number, y: number): [number, number] => [
    (x - LIGHT_BOX[0]) / (LIGHT_BOX[2] - LIGHT_BOX[0]),
    1 - (y - LIGHT_BOX[1]) / (LIGHT_BOX[3] - LIGHT_BOX[1]),
  ]
  const boxH = LIGHT_BOX[3] - LIGHT_BOX[1]
  const candleLight: FilmLayer = {
    id: 'candle-light',
    name: '烛光',
    kind: 'light',
    motionLabel: '随火苗慢慢起伏',
    color: '#ffb44a',
    ...place(LIGHT_BOX, z.light),
    lights: L.flames.flatMap((f, i) => {
      const at = toCard(f.base[0], f.base[1] - f.size[1] * 0.45)
      const k = glow(i)
      return [
        { at, radius: 40 / boxH, strength: (t: number) => 0.3 * k(t) },
        { at, radius: 160 / boxH, strength: (t: number) => 0.12 * k(t) },
      ]
    }),
  }
  // 11-30 鹿鹿：“4镜的地方，那个烟没和香对上”。原来是一张烟的画加位移扭曲，扭曲把烟的根部也推离了香头；
  // 现在是脚本逐格画的三缕烟（本地脚本），每缕从一根香的香头起，根部不动，越往上摆得越开
  const SM = L.smoke as unknown as { dir: string; frames: number; fps: number; box: number[] }
  const smoke: FilmLayer = {
    id: 'smoke',
    name: '香炉的烟',
    kind: 'sequence',
    motionLabel: '逐格换图，从香头往上飘',
    frames: Array.from({ length: SM.frames }, (_, k) => dir(`${SM.dir}/${String(k).padStart(2, '0')}.webp`)),
    fps: SM.fps,
    start: 0,
    ...place(SM.box as Box, z.smoke),
  }
  const all: FilmLayer[] = [
    plate('plate', '坐佛、布幔和地面（空板）', z.plate),
    plate('pillar-left', '左边红柱子', z.pillar),
    plate('pillar-right', '右边红柱子', z.pillar),
    plate('altar', '供桌和供品', z.altar),
    candleLight,
    ...flames,
    smoke,
    plate('cushions', '三个蒲团', z.cushions),
  ]
  return only ? all.filter((l) => only.some((o) => l.id === o || l.id.startsWith(`${o}-`))) : all
}

export const s04EmptyHall: FilmShot = {
  id: 's04-empty-hall',
  number: 4,
  name: '空殿佛像供桌',
  note: '固定机位。殿里正对着的坐佛、布幔、供桌和蒲团。供桌、柱子、蒲团是从背景空板上拿下来的单独纸片；四朵火苗轻轻地跳，烛光跟着慢慢起伏，香炉的烟慢慢飘。',
  ref: { start: 10.25, end: 11.583 },
  frames: FRAMES,
  camera: () => REF,
  // 从右前上方看：后面的坐佛空板，前面一排柱子和供桌，再前是蒲团
  breakdownView: { position: [85, 40, 135], target: [0, -6, 22] },
  layers: emptyHallLayers(),
}
