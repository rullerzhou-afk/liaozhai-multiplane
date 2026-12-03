// 开场、画壁（选镜头）和工作台的状态。
// 整片是一条 0 到 2 分 18 秒的时间线；镜头清单在 slots.ts，已拆的镜头数据直接用 film/shots 里的。
import { create } from 'zustand'
import { layerTextureUrl } from '../film/images'
import { FILM_FPS } from '../film/types'
import { FILM_SECONDS, SLOTS, referenceTime, slotAt, slotByNumber, type Slot } from './slots'

/**
 * loading 读取中 → ready 等点击 → clouds 云聚合 → wall 画壁（选镜头）→ studio 工作台
 */
export type Phase = 'loading' | 'ready' | 'clouds' | 'wall' | 'studio'
export type RevealKind = 'full' | 'quick'

/**
 * 素材在 assets/studio/，构建前由 scripts/sync-assets.mjs 复制到 public/assets/studio/。
 * 封面：封面 B 定稿转的 JPG（试过飞天图，鹿鹿说不如原来的精致，文件 cover-flight.jpg 留着没用）。
 * 云：照深蓝卷云另画的左右两团。
 * 歌：封面和画壁上放主题曲纯女声版（全曲）；工作台里放整片 v6 配的那条短歌，跟着播放头走。
 * 整片视频：v6 去掉声音、转成便于拖动的一份，给还没拆的镜头占位。
 */
export const COVER_URL = 'assets/studio/cover-bridge-and-mark-v2.jpg'
export const CLOUD_LEFT_URL = 'assets/studio/cloud-left.webp'
export const CLOUD_RIGHT_URL = 'assets/studio/cloud-right.webp'
// Cue the cover music just before the first clear note. The film has its own soundtrack.
export const THEME_SONG_URL = 'assets/studio/theme-song.m4a#t=2.06'
export const FILM_SONG_URL = 'assets/studio/film-song.mp3'
export const FILM_VIDEO_URL = 'assets/studio/film-v6.mp4'
const clipRevisions: Record<number, number> = { 1: 20, 2: 18, 5: 20, 6: 20, 7: 19, 9: 20, 10: 21, 11: 14, 13: 20, 17: 17, 18: 20, 19: 20, 20: 20, 21: 20, 22: 17, 23: 20, 24: 20, 25: 20, 26: 20, 27: 20, 30: 20, 31: 20, 33: 6, 34: 20, 35: 20, 36: 21, 37: 21, 39: 18, 40: 20, 41: 20, 42: 20, 43: 19, 44: 20, 45: 14, 46: 15, 47: 18, 48: 18 }
const clipBase = (n: number) => `assets/studio/clips-v${clipRevisions[n] ?? 5}/shot-${String(n).padStart(2, '0')}`
export const clipUrl = (n: number) => `${clipBase(n)}.mp4`
export const thumbUrl = (n: number) => `${clipBase(n)}.webp`

const STEP = 1 / FILM_FPS
const entrySlot = SLOTS.find((s) => s.number === Number(new URLSearchParams(location.search).get('shot')))

interface StudioState {
  phase: Phase
  /** 播放头在整片里的位置（秒） */
  time: number
  playing: boolean
  selectedLayer: string | null
  /** 只看片：镜头画面铺满 */
  cinema: boolean
  muted: boolean
  /** 拆解时放大层距（只对层距很小的镜头有用） */
  spread: boolean
  /** 刚从画壁点进来、还没开始播：镜头画面上放一个大播放键 */
  cued: boolean
  /** 工作台里播放时只在这一镜里循环；看整片（只看片）时不循环 */
  loop: boolean
  /** 拆开演示：id 每次加一触发一次。full 是摄影台铺满整屏的版本，quick 只在摄影台窗口里转过去 */
  reveal: { id: number; kind: RevealKind } | null
  /** 正在演示时是哪一种；演示完或跳过就是 null */
  revealing: RevealKind | null
  /** 关了小眼睛的画片：摄影台和镜头画面里都不画；“只看片”放整片时照常都画。换镜头就全打开 */
  hidden: string[]
  /** 新手引导开着没有 */
  tour: boolean
  /** 播放中这一镜的画片还没读完，停下来等 */
  buffering: boolean
  setTime: (t: number) => void
  setPlaying: (p: boolean) => void
  selectLayer: (id: string | null) => void
}

export const useStudio = create<StudioState>((set, get) => ({
  phase: 'loading',
  time: entrySlot?.start ?? 0,
  playing: false,
  selectedLayer: null,
  cinema: false,
  muted: false,
  spread: true,
  cued: false,
  loop: true,
  reveal: null,
  revealing: null,
  hidden: [],
  tour: false,
  buffering: false,
  setTime: (t) => {
    const time = Math.min(FILM_SECONDS - STEP, Math.max(0, t))
    // 换了镜头，选中的画片就不作数了
    const changed = slotAt(time).number !== slotAt(get().time).number
    set(changed ? { time, selectedLayer: null, hidden: [], cued: false } : { time, cued: false })
  },
  setPlaying: (p) => {
    if (p) playSongAt(get().time)
    else filmSong.pause()
    set(p ? { playing: true, cued: false, revealing: null } : { playing: false })
  },
  selectLayer: (id) => set({ selectedLayer: id }),
}))

/** 这一刻在哪一镜、第几格 */
export function useNow() {
  const time = useStudio((s) => s.time)
  const slot = slotAt(time)
  const frames = slot.shot ? slot.shot.frames : Math.max(1, Math.round((slot.end - slot.start) * FILM_FPS))
  const frame = Math.min(frames - 1, Math.max(0, Math.round((time - (slot.shot?.ref.start ?? slot.start)) * FILM_FPS)))
  return { time, slot, frame, frames }
}

// ───── 声音 ─────
/** 封面和画壁上的主题曲 */
export const themeSong = new Audio()
themeSong.preload = 'auto'
themeSong.loop = true
/** 工作台里跟着播放头走的那条（整片配的短歌） */
export const filmSong = new Audio()
filmSong.preload = 'auto'

function playSongAt(time: number) {
  filmSong.currentTime = time
  filmSong.play().catch(() => {})
}

let fadeTimer = 0
function fadeTheme(to: number, ms: number, then?: () => void) {
  window.clearInterval(fadeTimer)
  const from = themeSong.volume
  const t0 = performance.now()
  fadeTimer = window.setInterval(() => {
    const u = Math.min(1, (performance.now() - t0) / ms)
    themeSong.volume = from + (to - from) * u
    if (u >= 1) {
      window.clearInterval(fadeTimer)
      then?.()
    }
  }, 40)
}

export function setMuted(muted: boolean) {
  themeSong.muted = muted
  filmSong.muted = muted
  useStudio.setState({ muted })
}

/** 还没拆的镜头用的整片视频，由 Studio 挂上来 */
export const filmVideo: { el: HTMLVideoElement | null } = { el: null }

// ───── 预读 ─────
// 原来开场要把整片的画片（约 2,600 个文件、213 MB）全读完才出“入画”，网速慢要等很久（12/3 推送前复核提出，鹿鹿让改）。
// 现在开场只等封面、云和画壁缩略图；画片在后台按片中顺序读，点进哪一镜就先读哪一镜；
// 播放时这一镜还没读完就停下来等，歌也一起停，画面和歌词不会对不上。

/** 开场必须读完的：封面、云、画壁缩略图 */
export function openingUrls(): string[] {
  return [COVER_URL, CLOUD_LEFT_URL, CLOUD_RIGHT_URL, ...SLOTS.map((s) => thumbUrl(s.number))]
}

const slotUrlCache = new Map<number, string[]>()
/** 一镜要用的画片和逐格图 */
function slotUrls(slot: Slot): string[] {
  let urls = slotUrlCache.get(slot.number)
  if (!urls) {
    const set = new Set<string>()
    for (const l of slot.shot?.layers ?? []) {
      const texture = layerTextureUrl(l)
      if (texture) set.add(texture)
      else if (l.kind === 'sequence') l.frames.forEach((u) => set.add(u))
    }
    urls = [...set]
    slotUrlCache.set(slot.number, urls)
  }
  return urls
}

/** 开始读了的文件（同一个文件只读一次，正在读的就等同一个请求） */
const loads = new Map<string, Promise<void>>()
const loaded = new Set<string>()
const queue: string[] = []
let backgroundStarted = false

/** 读一个文件放进浏览器缓存。读不到也算读完，不让播放一直等 */
export function fetchOnce(url: string): Promise<void> {
  let load = loads.get(url)
  if (!load) {
    load = fetch(url)
      .then((r) => r.blob())
      .catch(() => undefined)
      .then(() => {
        loaded.add(url)
      })
    loads.set(url, load)
  }
  return load
}

async function backgroundWorker() {
  while (queue.length) {
    const url = queue.shift()!
    if (!loads.has(url)) await fetchOnce(url)
  }
}

/** 开场读完以后，在后台按片中顺序读全部画片；同时只开 4 个请求，给画壁上的片段留出带宽 */
export function startBackgroundLoading() {
  if (backgroundStarted) return
  backgroundStarted = true
  for (const slot of SLOTS) queue.push(...slotUrls(slot).filter((u) => !loaded.has(u)))
  for (let i = 0; i < 4; i++) backgroundWorker()
}

/** 这一镜插到最前面先读 */
export function loadSlotFirst(slot: Slot) {
  const urls = slotUrls(slot).filter((u) => !loads.has(u))
  if (!urls.length) return
  const first = new Set(urls)
  const rest = queue.filter((u) => !first.has(u))
  queue.splice(0, queue.length, ...urls, ...rest)
  if (!backgroundStarted) startBackgroundLoading()
}

export const slotLoaded = (slot: Slot) => slotUrls(slot).every((u) => loaded.has(u))

// ───── 一步步的动作 ─────
/** 点了“入画”：云合拢盖满，换成画壁，再散开 */
export function startOpening() {
  if (useStudio.getState().phase !== 'ready') return
  if (entrySlot) {
    enterShot(entrySlot.number)
    return
  }
  themeSong.volume = 1
  themeSong.play().catch(() => {})
  useStudio.setState({ phase: 'clouds' })
  window.setTimeout(() => useStudio.setState({ phase: 'wall' }), 2100)
}

let revealId = 0

/**
 * 拆开演示只在网址带 ?reveal 时开（录演示视频用）。
 * 鹿鹿 12/2 看过后说放在网站上有点画蛇添足，演示视频里挑最复杂的一镜用。
 */
export const REVEAL_DEMO = new URLSearchParams(location.search).has('reveal')

/** 在画壁上点了一镜：打开工作台，停在这一镜第一格，不自动播（鹿鹿 12/2：自动播体验不好） */
export function enterShot(number: number) {
  const slot = slotByNumber(number)
  loadSlotFirst(slot)
  filmSong.pause()
  fadeTheme(0, 700, () => themeSong.pause())
  useStudio.setState({ phase: 'studio', time: slot.start, playing: false, cued: true, cinema: false, selectedLayer: null, hidden: [] })
  if (REVEAL_DEMO) startReveal('full')
}

/** 摄影台上的“拆开看看”：停下，在当前这一格重演一遍整屏版 */
export function replayReveal() {
  filmSong.pause()
  useStudio.setState({ playing: false, cinema: false })
  startReveal('full')
}

function startReveal(kind: RevealKind) {
  const id = ++revealId
  useStudio.setState({ reveal: { id, kind }, revealing: kind })
  // 保险：画片一直没载入、演示没开始的话，过一会儿也把版面放回来，不让整页卡在演示里
  window.setTimeout(() => {
    if (useStudio.getState().reveal?.id === id) endReveal()
  }, 12000)
}

/** 某一张画片的小眼睛：关了就不在摄影台和镜头画面里画，再点一下打开 */
export function toggleHidden(id: string) {
  const { hidden } = useStudio.getState()
  useStudio.setState({ hidden: hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id] })
}

/** 演示放完或被跳过 */
export function endReveal() {
  if (useStudio.getState().revealing) useStudio.setState({ revealing: null })
}

/** 画壁上点“看整片”：从头全屏放 */
export function watchFilm() {
  loadSlotFirst(SLOTS[0])
  playSongAt(0)
  fadeTheme(0, 700, () => themeSong.pause())
  useStudio.setState({ phase: 'studio', time: 0, playing: true, cued: false, cinema: true, selectedLayer: null, revealing: null })
}

export function backToWall() {
  useStudio.setState({ phase: 'wall', playing: false, cinema: false, cued: false, selectedLayer: null, hidden: [], revealing: null, tour: false })
  filmSong.pause()
  themeSong.play().catch(() => {})
  fadeTheme(1, 900)
}

/**
 * 时钟：每秒 24 格往前走，顺带让短歌和占位视频跟住播放头。
 * 一直开着，暂停时只负责把视频停在播放头那一格。
 */
export function runClock() {
  let last = performance.now()
  let acc = 0
  let raf = 0
  /** 歌是因为等画片才停的，读完要接着放 */
  let waited = false
  let lookedAt = -1
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    const dt = (now - last) / 1000
    last = now
    const s = useStudio.getState()
    const video = filmVideo.el
    if (!s.playing) {
      acc = 0
      waited = false
      if (s.buffering) useStudio.setState({ buffering: false })
      if (!filmSong.paused) filmSong.pause()
      if (video) {
        if (!video.paused) video.pause()
        const slot = slotAt(s.time)
        const target = referenceTime(slot, s.time)
        if (!slot.shot && Math.abs(video.currentTime - target) > 0.02 && !video.seeking) video.currentTime = target
      }
      return
    }
    // 换到新的一镜：这一镜和下一镜插到后台读取的最前面（先插下一镜，这一镜排在它前面）
    const cur = slotAt(s.time)
    if (cur.number !== lookedAt) {
      lookedAt = cur.number
      const next = SLOTS[SLOTS.indexOf(cur) + 1]
      if (next) loadSlotFirst(next)
      loadSlotFirst(cur)
    }
    // 这一镜的画片还没读完：停在这一格等，歌也停；读完从这一格接着放
    if (!slotLoaded(cur)) {
      acc = 0
      if (!filmSong.paused) {
        filmSong.pause()
        waited = true
      }
      if (!s.buffering) useStudio.setState({ buffering: true })
      return
    }
    if (s.buffering) useStudio.setState({ buffering: false })
    if (waited) {
      waited = false
      playSongAt(s.time)
    }
    acc = Math.min(acc + dt, STEP * 4)
    let time = s.time
    while (acc >= STEP) {
      acc -= STEP
      time += STEP
    }
    // 有声时以歌曲为时钟。切换重画片时即使浏览器漏画几格，也不会把乐句往回拖。
    if (!filmSong.paused && !filmSong.seeking && filmSong.readyState >= 2) {
      time = Math.floor(filmSong.currentTime * FILM_FPS + 1e-6) * STEP
      acc = 0
    }
    if (time === s.time) return
    // 工作台里循环本镜：走出这一镜就回到它的开头，歌也跟着回去
    if (s.loop && !s.cinema) {
      const cur = slotAt(s.time)
      if (time >= cur.end - 1e-6 || time >= FILM_SECONDS - STEP) {
        acc = 0
        playSongAt(cur.start)
        s.setTime(cur.start)
        return
      }
    }
    if (time >= FILM_SECONDS - STEP) {
      useStudio.setState({ playing: false })
      return
    }
    s.setTime(time)
    if (video) {
      const slot = slotAt(time)
      const target = referenceTime(slot, time)
      if (slot.shot) {
        if (!video.paused) video.pause()
      } else if (video.paused) {
        video.currentTime = target
        video.play().catch(() => {})
      } else if (Math.abs(video.currentTime - target) > 0.25) {
        video.currentTime = target
      }
    }
  }
  raf = requestAnimationFrame(loop)
  return () => cancelAnimationFrame(raf)
}
