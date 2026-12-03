// 成片分层镜头的数据结构。单位：厘米。画片朝 +z 摆放，摄影机在画片前方朝 -z 拍，视线始终与画片垂直。
import type { Vec3 } from '../scene/types'

/** 成片的摄影机按每秒 24 格走；人物换图按各自的帧率（一般 12 帧/秒，即“一拍二”） */
export const FILM_FPS = 24

/** 一张画片在某一格的位移，都相对它的静止位置 */
export interface LayerPose {
  dx?: number
  dy?: number
  dz?: number
  /** 绕画片中心转，单位度，逆时针为正 */
  rot?: number
  /** 绕竖直的轴转（门轴），单位度；从上往下看逆时针为正，即 +x 转向 -z。轴的位置见 LayerBase.pivot */
  yaw?: number
  opacity?: number
  /** 绕画片中心放大缩小（1 是原大）；花瓣慢慢张开这类用 */
  scale?: number
}

interface LayerBase {
  id: string
  name: string
  /** 画片中心与大小（厘米） */
  x: number
  y: number
  z: number
  width: number
  height: number
  /** 随时间的位移；不写就不动 */
  motion?: (t: number) => LayerPose
  /** 竖直转轴的位置（世界坐标 x、z，厘米），pose.yaw 绕它转；不写就绕画片中心 */
  pivot?: { x: number; z: number }
  /** 画片本身先绕竖直轴转多少度再摆（门扇侧面那种和墙垂直的窄条用） */
  yaw0?: number
  /** 背面也画（会转过去露出背面的画片，比如门扇） */
  twoSided?: boolean
  /** 画片表里“怎么动”那一栏；不写就按有没有 motion 自动写 */
  motionLabel?: string
  /** 画片表里“种类”那一栏；不写就按 kind 写 */
  kindLabel?: string
}

/** 一张静止的画 */
export interface PlateLayer extends LayerBase {
  kind: 'plate'
  url: string
}

/** 逐帧换图：一组同样大小的透明画，按帧率依次换 */
export interface SequenceLayer extends LayerBase {
  kind: 'sequence'
  frames: string[]
  fps: number
  /** 从镜头的第几秒开始播；之前停在第一张，播完停在最后一张 */
  start: number
}

/** 会流动的云：一张画，用位移扭曲让云纹慢慢流动，不改变云的形状 */
export interface CloudLayer extends LayerBase {
  kind: 'cloud'
  url: string
  /** 画的像素尺寸，扭曲的波长按像素算 */
  pixels: [number, number]
  /** 扭曲幅度（像素） */
  amplitude: number
  /** 流动一圈的秒数 */
  period: number
}

/** 纯色衬底 */
export interface ColorLayer extends LayerBase {
  kind: 'color'
  color: string
}

/**
 * 灯光遮片：一张深色的“玻璃”，中间留一个柔边的亮圈，乘在后面所有画片上。
 * 多层摄影台上用遮片和滤色片打光；这里用它做油灯照出来的那一圈光。
 */
export interface ShadeLayer extends LayerBase {
  kind: 'shade'
  /** 亮圈中心在遮片上的位置（0–1，原点在左下） */
  center: (t: number) => [number, number]
  /** 亮圈半径，按遮片高度算 */
  radius: (t: number) => number
  /** 边缘过渡宽度，按遮片高度算 */
  soft: number
  /** 亮圈里乘的颜色 */
  lit: string
  /** 亮圈外乘的颜色 */
  dark: string
}

/**
 * 光：一张“加色”的玻璃，几团柔边的暖光叠加在后面的画片上，只会变亮。
 * 多层摄影台上烛光、灯光这类发亮的效果是另拍一遍光加上去的；这里每团光的亮度可以随时间变，做火苗的明暗跳动。
 */
export interface LightLayer extends LayerBase {
  kind: 'light'
  /** 光的颜色（直接按屏幕上的颜色值相加） */
  color: string
  /** 每团光：中心在这张玻璃上的位置（0–1，原点在左下，可以随时间动，比如跟着手里的灯）、半径（按玻璃高度算）、亮度（0–1，随时间） */
  lights: { at: [number, number] | ((t: number) => [number, number]); radius: number; strength: (t: number) => number }[]
}
/**
 * 矢量纸片：形状不是一张图，而是每一格算出来的轮廓（一个或几个闭合多边形），所以能真的变形，比如花瓣张开。
 * 里面可以平涂一个颜色再乘一层纸纹（grain），也可以当“取景框”露出一张贴图的一部分（picture），外面再勾一圈线。
 */
export interface ShapeLayer extends LayerBase {
  kind: 'shape'
  /** 这张纸片在画布上的范围（像素）；x、y、width、height 就是按它摆的，轮廓的坐标按它换成纸片上的位置 */
  box: [number, number, number, number]
  /** 轮廓：每个多边形是 [x0, y0, x1, y1, ...]，画布像素，首尾相接 */
  outline: (t: number) => number[][]
  /** 平涂的颜色（'#rrggbb'）；mapMode 为 'picture' 时不用 */
  color?: (t: number) => string
  /** 勾线：颜色和粗细（画布像素） */
  stroke?: (t: number) => { color: string; width: number }
  /** 贴图 */
  map: string
  /** 'grain'：贴图乘在平涂的颜色上（纸纹）；'picture'：直接露出贴图 */
  mapMode: 'grain' | 'picture'
  /** 贴图在画布上的位置（像素框），可以随时间变 */
  mapBox: (t: number) => [number, number, number, number]
  /** 纸纹乘上去的轻重，0–1；不写就是 1 */
  mapOpacity?: (t: number) => number
}
export type FilmLayer = PlateLayer | SequenceLayer | CloudLayer | ColorLayer | ShadeLayer | LightLayer | ShapeLayer

/**
 * 整格调色：3 行 4 列的颜色矩阵（sRGB，0–1），每行是 [r 系数, g 系数, b 系数, 常数]。
 * 剪样片时用的是 ffmpeg 的 eq 滤镜，它的实际效果和书上的公式差几个色阶，所以矩阵是拿同一格画面
 * 过一遍 ffmpeg 再按最小二乘拟合出来的，和样片对得上。
 */
export interface Grade {
  matrix: [number, number, number, number, number, number, number, number, number, number, number, number]
}

export interface FilmShot {
  id: string
  /** 清单里的镜号 */
  number: number
  name: string
  note: string
  /** 在整片 v6 样片里的起止秒，对照用 */
  ref: { start: number; end: number }
  /** 格数，24 格一秒 */
  frames: number
  /** 摄影机位置，按格取值 */
  camera: (frame: number) => Vec3
  /** 从远到近 */
  layers: FilmLayer[]
  /**
   * 拆解视图里把层距放大几倍，方便看清前后关系。只影响拆解视图，不影响镜头画面。
   * 层距很小的镜头（层几乎贴在一起）才需要。
   */
  spread?: number
  /** 拆解视图放大层距时按哪个机位缩放；不写就是最后一格的机位。两镜共用一套画片时写成同一个，拆解视图才接得上 */
  spreadRef?: Vec3
  /** 整格调色；不写就不调 */
  grade?: Grade
  /** 拆解视图的初始视角（世界坐标，厘米）；不写就自动对准摄影机工作的那一块 */
  breakdownView?: { position: [number, number, number]; target: [number, number, number] }
}
