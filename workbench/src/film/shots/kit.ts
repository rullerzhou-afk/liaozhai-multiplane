// 简单镜头共用的几样：一张 2560×1440 的画布（每像素 0.05 厘米，128 厘米宽）、正好拍满它的固定机位、按画布框摆纸片。
// 素材都按“和样片一格同画幅”的画布像素摆，烘图脚本写在 data/<镜>.json 里的 box 就是这个坐标。
import { asset } from '../../scene/actors'
import { cameraForView, placeBox, smooth, type Canvas2D } from '../geometry'
import type { FilmLayer, LayerPose } from '../types'

export type Box = [number, number, number, number]
export const CANVAS: Canvas2D = { width: 2560, height: 1440, cmPerPx: 0.05 }
/** 正好拍满整张画布的机位，离画布 98.9 厘米 */
export const FULL = cameraForView(CANVAS, 1280, 720, 2560)

export const dirOf = (shot: string) => (f: string) => asset(`layers/${shot}/${f}`)
export const frameUrls = (dir: (f: string) => string, sub: string, n: number) =>
  Array.from({ length: n }, (_, k) => dir(`${sub}/${String(k).padStart(2, '0')}.webp`))

/** 按画布框摆一张纸片（从 FULL 机位看大小、位置和画布上一样） */
export const at = (box: Box, z: number) => placeBox(CANVAS, box, z, FULL)

export function plate(
  dir: (f: string) => string,
  id: string,
  name: string,
  file: string,
  box: Box,
  z: number,
  extra: Partial<Omit<FilmLayer, 'kind'>> = {},
): FilmLayer {
  return { id, name, kind: 'plate', url: dir(file), ...at(box, z), ...extra } as FilmLayer
}

/** 画布上的点 → 某张框里的位置（0–1，原点左下），给灯光、遮片用 */
export const uvIn = (box: Box, x: number, y: number): [number, number] => [
  (x - box[0]) / (box[2] - box[0]),
  1 - (y - box[1]) / (box[3] - box[1]),
]

/** 换图：t 到了 at 就从 0 变到 1，中间留 fade 秒的叠化（0 就是一下子换） */
export const after = (t: number, at: number, fade = 0) => (fade > 0 ? smooth((t - at) / fade) : t >= at ? 1 : 0)

/** 画布像素的位移 → 深度 z 处的世界厘米（从 FULL 看位移量和画布上一样） */
export const shift = (dxPx: number, dyPx: number, z: number): LayerPose => {
  const s = (FULL.z - z) / FULL.z
  return { dx: dxPx * CANVAS.cmPerPx * s, dy: -dyPx * CANVAS.cmPerPx * s }
}

/** 一组数（逐格的火苗高矮之类）按时间平滑地连起来：和前后各一张平均，再在相邻两张之间平滑过渡 */
export function smoothSeries(values: number[], fps: number) {
  const v = (k: number) => values[Math.max(0, Math.min(values.length - 1, k))]
  const soft = (k: number) => (v(k - 1) + 2 * v(k) + v(k + 1)) / 4
  return (t: number) => {
    const x = t * fps
    const k = Math.floor(x)
    const s = smooth(x - k)
    return soft(k) * (1 - s) + soft(k + 1) * s
  }
}
/** [r, g, b]（0–255）→ '#rrggbb'，烘图脚本拟合出来的遮片颜色用 */
export const hex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/** 按曝光表换纸片；同一张在表里出现多格时，复用它的文件。folder 不写就用 id 当目录名。 */
export function exposedSequence(
  dir: (file: string) => string, id: string, name: string, drawing: { box: number[]; frames: number[] }, z: number,
  folder = id,
): FilmLayer {
  return {
    id, name, kind: 'sequence', fps: 24, start: 0,
    frames: drawing.frames.map((k) => dir(`${folder}/${String(k).padStart(2, '0')}.webp`)),
    ...at(drawing.box as Box, z),
  }
}
