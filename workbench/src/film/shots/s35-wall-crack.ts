// 第 35 镜 · 旧墙裂开成黑洞，他往下掉（样片 0:79.917–0:81.958，49 格）。接第 34 镜脚下云散开，接第 36 镜黑里坠落。
// 他往画里面坠，越来越小；身后的旧壁画裂开，裂缝变宽，碎块往黑里掉，剩一个边缘参差的黑洞。四角的粉云在最前面。固定机位。
// 层：背后的旧壁画墙（只给首帧生成的墙裂开，逐帧）→ 已散开的粉云（接第 34 镜，边缘继续往外退）→ 他（生成视频抠图，逐帧）。
// 鹿鹿 12-01：“人物单独生，背后的墙单独生，那个被撞开的云也单独生”。
// 他是真的往深处退：纸片沿着镜头的视线往后移，越远越小，穿过墙面一直退到墙后面。
// 样片量的身高（相对第一格）按 1 / (1 + 0.684 t + 3.33 t²) 拟合，即离镜头的距离一开始就在加、越加越快（加速往下掉）；画面上的位置往黑洞中心收。
import data from '../data/s35-wall-crack.json'
import { canvasToWorld, smooth } from '../geometry'
import type { FilmLayer, FilmShot } from '../types'
import { CANVAS, FULL, at, dirOf, frameUrls, type Box } from './kit'
const dir = dirOf('s35-wall-crack')
const L = data.layers
const Z = { plate: 0, hole: 0.5, clouds: 12, man: 40 }
/** 他：生成的视频抠出来的逐帧（首尾帧留边版，一拍二，视频加快 1.25 倍），按人物图原来的摆法换算到画布上 */
const MV = L['man-video']
/** 背后的墙：只给首帧（单独画的干净旧壁画）生成的墙裂开，破洞的样子由它自己演；整条当背后那一层用，不抠图 */
const WV = L['wall-video']
const MAN_BOX = MV.box as Box
const TARGET = data.man_target
/** 看上去的大小（相对第一格） */
const apparent = (t: number) => 1 / (1 + data.man_fall[0] * t + data.man_fall[1] * t * t)
/** 纸片沿视线往后退：画面上每一点都往 TARGET 收，收的比例就是看上去的大小 */
function fallPose(box: Box, z0: number) {
  const c0 = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]
  const p0 = at(box, z0)
  return (t: number) => {
    const s = apparent(t)
    // 离镜头的距离变成 1/s 倍
    const z = FULL.z - (FULL.z - z0) / s
    const a = canvasToWorld(CANVAS, TARGET[0] + (c0[0] - TARGET[0]) * s, TARGET[1] + (c0[1] - TARGET[1]) * s)
    const k = (FULL.z - z) / FULL.z
    return { dx: FULL.x + (a.x - FULL.x) * k - p0.x, dy: FULL.y + (a.y - FULL.y) * k - p0.y, dz: z - z0 }
  }
}
const fall = fallPose(MAN_BOX, Z.man)
const manLayer: FilmLayer = {
  id: 'man',
  name: '他（往深处坠，逐帧）',
  kind: 'sequence',
  frames: frameUrls(dir, MV.dir, MV.frames),
  fps: MV.fps,
  start: 0,
  motionLabel: '手脚乱抓乱蹬（一拍二）；沿视线往后退，越来越小；1.5–2.0 秒隐进黑洞',
  motion: (t) => ({ ...fall(t), opacity: 1 - smooth((t - 1.5) / 0.5) }),
  ...at(MAN_BOX, Z.man),
}
// 接 34 的洞口。取云序列第 14 格作首帧，四周的卷云继续往画外退。
const shotFrames = 49
export const s35WallCrack: FilmShot = {
  id: 's35-wall-crack',
  number: 35,
  name: '旧墙裂开，他往下掉',
  note: '粉云围在画边，继续往四周退。书生身后的壁画裂开，他越坠越小，消失在黑洞里。',
  ref: { start: 1918 / 24, end: 1967 / 24 },
  frames: shotFrames,
  camera: () => FULL,
  breakdownView: { position: [190, 70, 120], target: [0, 0, -40] },
  layers: [
    {
      id: 'wall',
      name: '旧壁画墙裂开（逐帧）',
      kind: 'sequence',
      frames: frameUrls(dir, WV.dir, WV.frames),
      fps: WV.fps,
      start: 0,
      motionLabel: 'AI 生成的墙裂开（一拍二）',
      ...at(WV.box as Box, Z.plate),
    },
    {
      id: 'clouds',
      name: '继续往外退的粉云',
      kind: 'sequence',
      frames: frameUrls(dir, 'clouds-open-sr-v2', shotFrames),
      fps: 24,
      start: 0,
      motionLabel: '中心已露出壁画，四角云边缓缓外移',
      ...at(WV.box as Box, Z.clouds),
    },
    manLayer,
  ],
}
