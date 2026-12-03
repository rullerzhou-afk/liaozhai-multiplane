// 第 10 镜 · 含光脸特写（样片 0:23.583–0:26.583，3 秒）。
// 第 9 镜他仰脸看呆了，切回她：固定机位，灯在左下，光圈照着她的脸，随火苗轻轻起伏。
// 用的是第 7 镜同一套画片（壁画、柱子、灯光遮片、手和油灯），只换了机位：摄影机停在第 7 镜最后那张脸前面，再推近一点。
// 机位是拿样片这一镜的画面去和壁画那一条做多档缩放的匹配量出来的（取景宽 745 像素，中心 1856、372）。
import { halfExtent } from '../../shots/geometry'
import { cameraForView } from '../geometry'
import type { FilmLayer, FilmShot } from '../types'
import { MURAL_CANVAS, lampOnMuralLayers } from './s07-lamp-on-mural'

const FRAMES = 72
const CAM = cameraForView(MURAL_CANVAS, 1856, 372, 745)
const camAt = () => CAM
/** 火苗在画面上的位置（按样片量的）；灯随手轻轻晃是共用那一套里带的 */
const flameOnScreen = (): [number, number] => [0.333, 0.552]

// 12-03 按色差报告补的灯光（草稿，待鹿鹿确认）：样片 v6 这一镜灯旁边她的耳朵和脸颊上有一团很亮的暖光，手和灯碗暗一些，
// 背景的红也淡一点。拿样片和工作台渲染逐格平均（屏幕颜色值），网格搜形状、每通道最小二乘解颜色，误差从 317 降到 147。
// 两层都贴着摄影机、在手和灯前面（离摄影机 7 厘米，手是 8 厘米），盖住整个画面。
/** 盖满画面、离摄影机 d 厘米的一张玻璃 */
function screenGlass(d: number) {
  const { halfWidth, halfHeight } = halfExtent(d)
  return { x: CAM.x, y: CAM.y, z: CAM.z - d, width: halfWidth * 2, height: halfHeight * 2 }
}
/** 和第 7 镜光圈同样的起伏（1.3、3.1 赫兹），暖光跟着火苗轻轻跳 */
const flicker = (t: number) => 1 + 0.05 * Math.sin(2 * Math.PI * 1.3 * t) + 0.03 * Math.sin(2 * Math.PI * 3.1 * t + 1)
const faceLight: FilmLayer[] = [
  {
    id: 'face-shade',
    name: '手和灯碗压暗',
    kind: 'shade',
    motionLabel: '不动',
    center: () => [0.4, 0.1],
    radius: () => 0.3,
    soft: 0.3,
    lit: '#beafa3',
    dark: '#eefcff',
    ...screenGlass(7),
  },
  {
    id: 'face-glow',
    name: '脸上的灯光',
    kind: 'light',
    color: '#ffd757',
    motionLabel: '随火苗轻轻起伏',
    lights: [{ at: [0.5, 0.45], radius: 0.18, strength: (t) => 0.3005 * flicker(t) }],
    ...screenGlass(6.9),
  },
]

export const s10HanguangFace: FilmShot = {
  id: 's10-hanguang-face',
  number: 10,
  name: '含光脸特写',
  note: '固定机位的脸部特写。和第 7 镜是同一套画片，只是摄影机停在她脸前、推近了一点；灯在左下，光圈随火苗起伏。',
  ref: { start: 23.583, end: 26.583 },
  frames: FRAMES,
  camera: () => CAM,
  // 从左前方看：摄影机贴近壁画右上那张脸，手和灯、灯光遮片悬在它前面
  breakdownView: { position: [-40, 55, 150], target: [42, 22, 22] },
  // 样片里灯比第 7 镜结尾大约 15%。样片这一镜也比第 7 镜结尾亮，光圈更大：
  // 圆心、半径、过渡宽度和暗处颜色是拿样片四格的明暗（模糊后）和壁画那一块逐点比、网格搜出来的；亮处颜色沿用第 7 镜的暖色
  // 12-03 鹿鹿：“这个地方烛火不会动”。改用第 7、43 镜那套会动的火苗（只留灯芯的手 + 逐格火苗），火苗跟着手一起走
  layers: lampOnMuralLayers(camAt, flameOnScreen, {
    handSize: 1.24,
    lightOffset: [0.107, 0.008],
    lightRadius: 0.8,
    lightSoft: 0.56,
    dark: '#1a2c5c',
    movingFlame: true,
  }).concat(faceLight),
}
