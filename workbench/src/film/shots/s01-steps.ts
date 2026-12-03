// 第 1 镜 · 脚步特写走过草地（样片 0:00–0:02.0，48 格）。全片第一个镜头。
// 横着跟拍：他朝右走，在画面里不挪；照真的多层摄影台的做法，机位不动，各层按自己的快慢往左移，越近越快。
// 样片里天和远山每格约 3.2 画布像素，地面、黄花、草和近景树干都是约 48 像素；拆开看要有前后，近处几层的快慢稍微拉开（地面 44、花 46、草 48.4、树干 52）。
// 地面的快慢对着他落地那只脚往后移的速度（生成视频里量的每格约 44 画布像素），脚不打滑。
// 层：天和远山 → 土地 → 他的袍子下摆和两只鞋（生成视频抠图，12 帧/秒）→ 黄花 → 草 → 两棵树干（开头一棵挡在他前面移出去，快结束时右边进来一棵）。
import data from '../data/s01-steps.json'
import type { FilmLayer, FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, shift, type Box } from './kit'
const dir = dirOf('s01-steps')
const L = data.layers
const V = data.speed_px_per_frame
const FV = L['feet-video']
const Z = { far: 0, ground: 8, feet: 12, flowers: 16, grassBack: 20, grass: 24, trunk: 34 }
// 他在样片里比生成视频的首帧偏左约 200 画布像素（袍子前沿量的）
const FEET_DX = -200
// 草图里草丛之间有空，后面再垫一排同样的草（三张接长、错开半张、稍慢、压暗一点），补上空当也多一层前后
const GRASS_BACK = { dx: 1280, v: 47.2 }
/** 每格往左 v 画布像素 */
const slide = (v: number, z: number) => (t: number) => shift(-v * t * 24, 0, z)
const moved = (b: number[], dx: number): Box => [b[0] + dx, b[1], b[2] + dx, b[3]]
// 第二棵树干：样片 1.625 秒（第 39 格）那一格左边在 2472，按树干的快慢往回推到第 0 格
const TRUNK_B_LEFT = 2472 + V.trunk * 39
const slider = (id: string, name: string, file: string, box: Box, v: number, z: number): FilmLayer =>
  plate(dir, id, name, file, box, z, { motion: slide(v, z), motionLabel: `每格往左 ${v} 像素` })
export const s01Steps: FilmShot = {
  id: 's01-steps',
  number: 1,
  name: '脚步特写走过草地',
  note: '横着跟拍他朝右走的脚。机位不动，天和远山、土地、黄花、草、近景树干各自按不同的快慢往左移，越近越快，这是多层摄影台拍横移的做法；他的袍子下摆和两只鞋是 AI 生成的视频（原地走），按品红底抠出来逐格换，地面移动的快慢对着他落地那只脚。',
  ref: { start: 0, end: 2.0 },
  frames: 48,
  camera: () => FULL,
  breakdownView: { position: [170, 60, 190], target: [0, 0, 30] },
  layers: [
    slider('far', '天和远山', L.far.file, L.far.canvas_box as Box, V.far, Z.far),
    slider('ground', '土地（左右镜像接长）', L.ground.file, L.ground.box as Box, V.ground, Z.ground),
    {
      id: 'feet',
      name: '他的袍子下摆和鞋（视频抠图）',
      kind: 'sequence',
      motionLabel: '逐格换图（原地走）',
      frames: frameUrls(dir, FV.dir, FV.frames),
      fps: FV.fps,
      start: 0,
      ...at(moved(FV.box, FEET_DX), Z.feet),
    },
    slider('flowers', '黄花', L.flowers.file, L.flowers.box as Box, V.flowers, Z.flowers),
    slider('grass-back', '草（后排）', L['grass-back'].file, moved(L['grass-back'].box, -GRASS_BACK.dx), GRASS_BACK.v, Z.grassBack),
    slider('grass', '草', L.grass.file, L.grass.box as Box, V.grass, Z.grass),
    slider('trunk', '近景树干', L.trunk.file, moved(L.trunk.box, L.trunk.dx), V.trunk, Z.trunk),
    slider('trunk-b', '近景树干（第二棵）', L['trunk-b'].file, moved(L['trunk-b'].box, TRUNK_B_LEFT - L['trunk-b'].box[0]), V.trunk, Z.trunk),
  ],
}
