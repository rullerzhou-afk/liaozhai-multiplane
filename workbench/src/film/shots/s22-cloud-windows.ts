// 第 22 镜 · 云里嵌戏（样片 0:56.292–1:02.3，6 秒）。
// 素材是鹿鹿认可的那一版分层（本地脚本烘出来的），运镜照本地样片：
// 从夜里相依的近景极慢地往外松，再慢慢拉到整张画，最后一秒停住。她要求过这一镜不加视差，所以几层贴得很近，
// 画面和样片基本一样；拆解视图里把层距放大了看。
import { frameUrls } from './kit'
import { asset } from '../../scene/actors'
import data from '../data/s22-cloud-windows.json'
import { cameraForView, clamp, placeBox, smooth, type Canvas2D } from '../geometry'
import type { FilmLayer, FilmShot } from '../types'

const C: Canvas2D = { width: 2560, height: 1440, cmPerPx: 0.1 }
const FRAMES = 144
const dir = (f: string) => asset(`layers/s22-cloud-windows/${f}`)

// ---- 运镜：先定每一格往外拉的速度，再累加成取景宽度（照 render_shot.py） ----
function speed(ts: number) {
  if (ts < 1.8) return 0.07
  if (ts < 2.4) return 0.07 + (1 - 0.07) * smooth((ts - 1.8) / 0.6)
  if (ts < 5.0) return (1 - smooth((ts - 2.4) / 2.6)) ** 1.5
  return 0
}
const progress: number[] = (() => {
  const v = Array.from({ length: FRAMES }, (_, k) => speed(k / 24))
  const e = [0]
  for (let k = 1; k < FRAMES; k++) e.push(e[k - 1] + v[k - 1])
  return e.map((x) => x / e[FRAMES - 1])
})()
const START = { cx: 1870, cy: 1074, vw: 1300 }
const END = { cx: 1280, cy: 720, vw: 2560 }

function view(frame: number) {
  const e = progress[clamp(Math.round(frame), 0, FRAMES - 1)]
  const vw = START.vw * (END.vw / START.vw) ** e
  const k = (vw - START.vw) / (END.vw - START.vw)
  const vh = (vw * 9) / 16
  const cx = clamp(START.cx + (END.cx - START.cx) * k, vw / 2, C.width - vw / 2)
  const cy = clamp(START.cy + (END.cy - START.cy) * k, vh / 2, C.height - vh / 2)
  return { cx, cy, vw }
}

/** 参考机位：最后一格的整张画。各层按它缩放，停在整张画时和合成稿逐像素对位 */
const REF = cameraForView(C, END.cx, END.cy, END.vw)

/**
 * 深度（厘米）：窗里的背景在 0，人物和仙鹤离背景 0.5 厘米，云层在 1.5 厘米。
 * 层距越大，往外拉时近的层放大得越快；她要的是不加视差，所以贴得很近，开头一格云层只比样片大 0.75%。
 */
const Z = { back: -0.5, window: 0, figure: 0.5, cloud: 1.5 }

type Box = [number, number, number, number]
const layers: FilmLayer[] = [
  { id: 'backing', name: '衬底', kind: 'color', color: '#c8c8c8', ...placeBox(C, [0, 0, C.width, C.height], Z.back, REF) },
]
for (const l of data.layers) {
  const box = l.box as Box
  if (l.kind === 'plate' && l.file) {
    layers.push({ id: l.id, name: l.name, kind: 'plate', url: dir(l.file), ...placeBox(C, box, Z.window, REF) })
  } else if (l.kind === 'sequence' && l.dir) {
    const frames = Array.from({ length: l.frames ?? 0 }, (_, i) => dir(`${l.dir}/${String(i).padStart(2, '0')}.webp`))
    layers.push({
      id: l.id,
      name: l.name,
      kind: 'sequence',
      frames,
      fps: l.fps ?? 12,
      start: l.start ?? 0,
      ...placeBox(C, box, Z.figure, REF),
    })
  }
}
const cloud = data.layers.find((l) => l.kind === 'cloud')
if (cloud?.file) {
  layers.push({
    id: 'cloud',
    name: cloud.name,
    kind: 'cloud',
    url: dir(cloud.file),
    pixels: [C.width, C.height],
    amplitude: 5,
    period: 5,
    ...placeBox(C, cloud.box as Box, Z.cloud, REF),
  })
}
// 从远到近：衬底、四个窗的背景、仙鹤和人物、云层
const order = (l: FilmLayer) => (l.kind === 'color' ? 0 : l.kind === 'plate' ? 1 : l.kind === 'sequence' ? 2 : 3)
layers.sort((a, b) => order(a) - order(b))

// 第 21 镜在转场第 38 格结束，第 39–41 格是花瓣向左出画的余程。
const openingHeight = START.vw * 9 / 16
layers.push({
  id: 'petal-exit', name: '揭开画面的莲花瓣', kind: 'sequence',
  frames: frameUrls(dir, 'petal-exit-v2', 3), fps: 24, start: 0,
  ...placeBox(C, [START.cx - START.vw / 2, START.cy - openingHeight / 2,
    START.cx + START.vw / 2, START.cy + openingHeight / 2], 2, cameraForView(C, START.cx, START.cy, START.vw)),
  motion: (t) => ({ opacity: t < 3 / 24 ? 1 : 0 }),
})

export const s22CloudWindows: FilmShot = {
  id: 's22-cloud-windows',
  number: 22,
  name: '云里嵌戏',
  note: '一张画里，云的褶皱嵌着四场小戏：清晨递莲花、白天喂仙鹤、黄昏画像、夜里相依。镜头从夜景近景慢慢拉到整张画。',
  ref: { start: 1351 / 24, end: 62.3 },
  frames: FRAMES,
  camera: (f) => {
    const v = view(f)
    return cameraForView(C, v.cx, v.cy, v.vw)
  },
  layers,
  spread: 24,
  // 剪样片 v2 起这一镜整体降了饱和（鹿鹿说 0:57 太艳丽），用的是 eq=saturation=0.72:contrast=0.96:brightness=0.01。
  // 矩阵是拿本镜最后一格过一遍同样的 ffmpeg 滤镜拟合的，平均误差约 2/255。
  grade: {
    matrix: [0.79, 0.1448, 0.0255, 0.008, 0.0744, 0.8544, 0.0292, 0.0254, 0.0708, 0.1481, 0.7432, 0.0051],
  },
}
