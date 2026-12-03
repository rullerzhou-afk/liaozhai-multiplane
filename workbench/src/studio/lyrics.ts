// 歌词（鹿鹿 12/2：“我们的歌词很重要”）。
// 中文和起止时间照成片那首短歌（鹿鹿 11/22 重剪版）的字幕，17 句。
// 英文：几轮审校后的合稿（本地记录）；
// 鹿鹿 12/2 定：第 9 句留 You、第 15 句用 as a bride、第 17 句留 One lotus / one world，美式拼写。
// 第 17 句字幕原本到 2:12.2，那时片名“幻由人生”已经出来了，鹿鹿 12/2 定：唱到第 49 镜结束（2:09.6）就收。
//
// 版式是竖排题签（鹿鹿 12/2 选的 B）：中文竖写在一条纸签上，贴在画面一个角上；
// 英文界面在它下面多一张横的小签。中文界面只放中文。
// 在多层摄影台上，题签是离摄影机最近的玻璃：中文一块，英文一块，各占画片表的一行。

export type Spot = 'LT' | 'RT' | 'LB' | 'RB'

export interface Lyric {
  t0: number
  t1: number
  zh: [string, string]
  en: [string, string]
  /** 这一句题签贴哪个角；一句唱完之前不挪（鹿鹿 12/2） */
  spot: Spot
}

/**
 * 题签贴哪个角：用工作台实际画出来的画面每 1/4 秒截一张，看哪个角挡到的线条最少；
 * 一句一个角，唱完之前不挪，换句时才换角（鹿鹿 12/2：同一句换位置看上去很花）。
 * 原来第 2、4、7、10 句中途切镜会换角，12/2 按各镜截图重挑：2、4 放右上，7 放左上，10 放右下（接着第 9 句）。
 * 核对页在本地。
 */
export const LYRICS: Lyric[] = [
  { t0: 1.888, t1: 6.318, zh: ['古寺灯一盏', '照见半面墙'], en: ['One lamp in an old temple', 'lights up half a wall'], spot: 'RT' },
  { t0: 8.588, t1: 13.778, zh: ['青绿山外云', '卷着旧时光'], en: ['Clouds beyond blue-green hills', 'curl around the years gone by'], spot: 'RT' },
  { t0: 14.948, t1: 21.118, zh: ['我拈一朵莲', '长发垂肩旁'], en: ['I hold a lotus', 'long hair loose on my shoulders'], spot: 'RB' },
  { t0: 21.178, t1: 27.418, zh: ['画里一百年', '等你这道光'], en: ['A hundred years in the painting', 'waiting for your light'], spot: 'RT' },
  { t0: 28.798, t1: 33.878, zh: ['风从画里来', '吹暗了灯火'], en: ['Wind blows from the painting', 'and dims the flame'], spot: 'RT' },
  { t0: 35.428, t1: 42.058, zh: ['我在云那边', '等你来寻我'], en: ['I am beyond the clouds', 'waiting for you to find me'], spot: 'LT' },
  { t0: 42.098, t1: 45.318, zh: ['一步入画', '一梦千年'], en: ['One step into the painting', 'one dream, a thousand years'], spot: 'LT' },
  { t0: 45.348, t1: 48.828, zh: ['云作长阶', '花作人间'], en: ['Clouds for a stairway', 'flowers for a world'], spot: 'LT' },
  { t0: 48.858, t1: 58.698, zh: ['你回头一笑', '天地都无言'], en: ['You look back and smile', 'heaven and earth fall silent'], spot: 'RB' },
  { t0: 58.808, t1: 68.148, zh: ['我忘了来路', '也忘了时间'], en: ['I forget the way I came', 'and I forget time'], spot: 'RB' },
  { t0: 68.188, t1: 73.638, zh: ['忽闻金甲声', '踏碎满天云'], en: ['A sudden clang of golden armor', 'clouds shatter underfoot'], spot: 'LT' },
  { t0: 74.538, t1: 81.138, zh: ['来不及道别', '脚下万丈深'], en: ['No time to say goodbye', 'a bottomless drop below'], spot: 'LB' },
  { t0: 93.795, t1: 96.875, zh: ['一步出画', '一梦已远'], en: ['One step out of the painting', 'one dream, already far'], spot: 'LT' },
  { t0: 96.895, t1: 100.335, zh: ['灯还亮着', '墙还在眼前'], en: ['The lamp is still lit', 'the wall still there'], spot: 'RT' },
  { t0: 100.375, t1: 109.905, zh: ['只是画中人', '长发已高盘'], en: ['But the girl in the painting', 'wears her hair up as a bride'], spot: 'RT' },
  { t0: 109.965, t1: 118.265, zh: ['我低眉不语', '像似从未相见'], en: ['I lower my eyes in silence', 'as if we had never met'], spot: 'RT' },
  { t0: 120.235, t1: 129.6, zh: ['一朵莲花', '一个世界'], en: ['One lotus', 'one world'], spot: 'RT' },
]

/** 画片表里的两行；也是小眼睛用的 id */
export const LYRIC_ZH = 'lyric-zh'
export const LYRIC_EN = 'lyric-en'
export const isLyricLayer = (id: string | null) => id === LYRIC_ZH || id === LYRIC_EN

/** 淡入淡出（秒） */
const FADE = 0.25

export interface LyricNow {
  lyric: Lyric
  index: number
  spot: Spot
  /** 0–1，句首句尾淡入淡出 */
  alpha: number
}

export function lyricAt(time: number): LyricNow | null {
  const index = LYRICS.findIndex((l) => time >= l.t0 && time < l.t1)
  if (index < 0) return null
  const lyric = LYRICS[index]
  const alpha = Math.min(1, (time - lyric.t0) / FADE, (lyric.t1 - time) / FADE)
  return { lyric, index, spot: lyric.spot, alpha: Math.max(0, alpha) }
}

/** 这一镜（片中 from–to 秒）里唱到的几句 */
export const lyricsBetween = (from: number, to: number) => LYRICS.filter((l) => l.t1 > from && l.t0 < to)

// ───── 画题签 ─────
// 镜头画面上的那一层和摄影台上的玻璃用同一个画法，两边看到的一模一样。
// 尺寸都按画面宽度的比例写（1 = 画面宽），和对比页 B 一致。
const INK = '#2a2119'
/** 英文小签最宽多少（画面宽的比例）；换成 Huabi Serif 后放到 0.20，17 句每半句都单行（鹿鹿 12/2） */
const ENW = 0.2
const PAPER = '#efe5cd'
const EDGE = '#b8a37c'
// 开源字体（鹿鹿 12/2 定），随工作台一起发，说明和许可在 fonts/README.md；后面的系统字体只是万一没载上时的退路
const ZH_FONT = '"Huabi Kai", "Kaiti SC", "STKaiti", "KaiTi", "Songti SC", "Noto Serif SC", serif'
const EN_FONT = '"Huabi Serif", Baskerville, "Hoefler Text", Georgia, "Times New Roman", serif'
/** 画题签前要点名载入的字体（只在画布上用，浏览器不会自己下载） */
export const LYRIC_FONT_LOADS = ['20px "Huabi Kai"', 'italic 20px "Huabi Serif"']
/** 英文按小写 x 的高度定字号，和原来的 Baskerville 斜体看起来一样大（它的 x 高是字号的 0.414） */
const EN_XH = 0.414
const MX = 0.032
const MY = 0.06 // 按画面高度
const GAP = 0.011

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > max) {
      out.push(line)
      line = word
    } else line = next
  }
  if (line) out.push(line)
  return out
}

function paper(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, W: number, fill: string) {
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'
  ctx.shadowBlur = W * 0.009
  ctx.shadowOffsetY = W * 0.003
  ctx.fillStyle = fill
  ctx.fillRect(x, y, w, h)
  ctx.restore()
  ctx.strokeStyle = EDGE
  ctx.lineWidth = Math.max(1, W * 0.0008)
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
}

/**
 * 在一张和画面一样比例的画布上画题签。zh、en 分别管中文签和英文小签画不画；
 * 英文签的位置按“两张都在”算，只关掉中文时英文不挪。
 * withEn：这个语言下有没有英文签（决定中文签在角上要不要给英文让位）。
 */
export function drawLyric(ctx: CanvasRenderingContext2D, W: number, H: number, lyric: Lyric, spot: Spot, opt: { zh: boolean; en: boolean; withEn: boolean }) {
  const fs = W * 0.025
  const zw = 2 * fs * 1.5 + 2 * W * 0.009
  const n = Math.max(...lyric.zh.map((s) => [...s].length))
  const zh = n * fs * 1.18 + 2 * W * 0.012
  // 英文小签：每半句一行，太长就折行
  const base = W * 0.0155
  ctx.font = `italic ${base}px ${EN_FONT}`
  ctx.textBaseline = 'alphabetic' // 量 x 高要按基线量；同一张画布上回画过的是 top
  // Huabi Serif 同字号下比 Baskerville 大一圈：量实际用上的字体的 x 高再缩，没载上退回系统字体时也不会变小
  const efs = base * (EN_XH / (ctx.measureText('x').actualBoundingBoxAscent / base || EN_XH))
  ctx.font = `italic ${efs}px ${EN_FONT}`
  const maxInner = W * ENW - 2 * W * 0.01
  const enLines = opt.withEn ? lyric.en.flatMap((s) => wrap(ctx, s, maxInner)) : []
  const ew = opt.withEn ? Math.min(W * ENW, Math.max(...enLines.map((l) => ctx.measureText(l).width)) + 2 * W * 0.01) : 0
  const eh = opt.withEn ? enLines.length * efs * 1.35 + 2 * W * 0.006 : 0
  const gap = opt.withEn ? W * GAP : 0
  const left = spot[0] === 'L'
  const top = spot[1] === 'T'
  const xz = left ? W * MX : W * (1 - MX) - zw
  const xe = left ? W * MX : W * (1 - MX) - ew
  const yz = top ? H * MY : H * (1 - MY) - eh - gap - zh
  const ye = yz + zh + gap

  if (opt.zh) {
    paper(ctx, xz, yz, zw, zh, W, PAPER)
    ctx.fillStyle = INK
    ctx.font = `${fs}px ${ZH_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    // 竖排从右往左读：前半句在右边一列
    lyric.zh.forEach((half, col) => {
      const cx = xz + zw - W * 0.009 - fs * 1.5 * (col + 0.5)
      ;[...half].forEach((ch, i) => ctx.fillText(ch, cx, yz + W * 0.012 + i * fs * 1.18 + fs * 0.09))
    })
  }
  if (opt.en && opt.withEn) {
    paper(ctx, xe, ye, ew, eh, W, 'rgba(239, 229, 205, 0.92)')
    ctx.fillStyle = INK
    ctx.font = `italic ${efs}px ${EN_FONT}`
    ctx.textAlign = left ? 'left' : 'right'
    ctx.textBaseline = 'top'
    const tx = left ? xe + W * 0.01 : xe + ew - W * 0.01
    enLines.forEach((l, i) => ctx.fillText(l, tx, ye + W * 0.006 + i * efs * 1.35 + efs * 0.12))
  }
}
