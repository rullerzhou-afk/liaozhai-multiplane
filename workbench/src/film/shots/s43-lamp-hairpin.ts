// 第 43 镜 · 灯照到金花簪（样片 1:40.292–1:45.750，5.5 秒）。
// 出画后他举灯照壁画：镜头从含光的裙摆往上摇，经过手、腰间的玉佩、肩上的金饰，停在盘起来的头发和金花簪上。
// 和第 7 镜同一个做法（壁画、灯光遮片、手和油灯，手和灯跟着摄影机走），壁画换成盘发那一条竖的，没有柱子。
// 取景路线是拿样片每 0.25 秒一格和壁画那一条做多档缩放的边缘匹配量出来的（往上摇的同时略微拉远）。
import { asset } from '../../scene/actors'
import data from '../data/s43-lamp-hairpin.json'
import { cameraForView, keyframes, smooth, type Canvas2D } from '../geometry'
import type { FilmShot } from '../types'
import { hex } from './kit'
import { lampOnMuralLayers } from './s07-lamp-on-mural'
/** 盘发那一条：原图 1440×2560，是整幅壁画（3 米宽、1232 像素）里 360 像素宽的一段 */
const UPDO: Canvas2D = { width: 1440, height: 2560, cmPerPx: (300 / 1232) * (360 / 1440) }
const FRAMES = 131
// 取景中心 y 按匹配结果（每 0.5 秒取一个），中心 x 和取景宽度匹配出来有一两档的抖动，按直线拉平
const CY: [number, number][] = [
  [0.04, 2270], [0.54, 2143], [1.04, 1952], [1.54, 1736], [2.04, 1482], [2.54, 1220], [3.04, 947], [3.54, 644], [4.04, 425], [4.54, 381], [5.46, 381],
]
const KEYS = CY.map(([t, cy]) => {
  const k = Math.min(1, t / 3.3)
  return { t, v: [690 + 29 * k, cy, 1050 + 150 * k] }
})
const camAt = (t: number) => {
  const [cx, cy, vw] = keyframes(KEYS, t)
  return cameraForView(UPDO, cx, cy, vw)
}
/** 火苗在画面上的位置：样片里灯在左下，跟着往上摇慢慢抬高一点（0.71 → 0.63） */
const flameOnScreen = (t: number): [number, number] => [0.198, 0.71 - 0.08 * smooth(t / 5.3)]
const S = data.shade
export const s43LampHairpin: FilmShot = {
  id: 's43-lamp-hairpin',
  number: 43,
  name: '灯照到金花簪',
  note: '出画后他举灯照壁画，镜头从裙摆往上摇到盘起来的头发和金花簪。和第 7 镜同一个做法，壁画换成盘发那一条竖的；手、灯和灯光跟着摄影机走。',
  ref: { start: 100.292, end: 105.75 },
  frames: FRAMES,
  camera: (f) => camAt(f / 24),
  breakdownView: { position: [-120, 60, 170], target: [0, 10, 20] },
  layers: lampOnMuralLayers(camAt, flameOnScreen, {
    // 样片里灯碗宽是画面宽的 14%，手和灯那张原图的灯碗宽 310 像素：183 × 1024 ÷ (720 × 310) ≈ 0.84
    handSize: 0.84,
    // 遮片按样片拟合（各格的亮度比按画面位置取中位数，再网格搜）：亮圈中心在画面 (0.40, 0.70)
    lightOffset: [0.4 - 0.198, 0.7 - 0.667],
    lightRadius: S.radius,
    lightSoft: S.soft,
    lit: hex(S.lit),
    dark: hex(S.dark),
    mural: { url: asset(`layers/s43-lamp-hairpin/${data.layers.mural.file}`), canvas: UPDO, name: '壁画（盘发那一条）' },
    pillar: false,
    // 和第 7 镜一样用会跳的火苗（手和灯换成只有灯芯的那张，火苗单独逐格换图）；原来是画死在灯上的，往上摇时不跳（鹿鹿 12/2）
    movingFlame: true,
  }),
}
