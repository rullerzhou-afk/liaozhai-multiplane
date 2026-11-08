import { create } from 'zustand'
import { scenes } from './scene'
import { SHOT_FRAMES } from './shots/constants'

export type Mode = 'preview' | 'recording' | 'playback'

export interface Take {
  /** 片段编号，只用作 React key */
  key: number
  sceneId: string
  cameraId: number
}

/** 老电影效果，每项 0–1，0 为关闭 */
export interface FilmSettings {
  enabled: boolean
  grade: number
  grain: number
  flicker: number
  weave: number
  vignette: number
  dust: number
  soften: number
}

/** 默认值由鹿鹿 2026-11-07 试看后调定；用户可以自己再调 */
export const defaultFilm: FilmSettings = {
  enabled: true,
  grade: 0.6,
  grain: 0.35,
  flicker: 0.1,
  weave: 0.1,
  vignette: 0.2,
  dust: 0.35,
  soften: 0.25,
}

interface State {
  selectedSceneId: string
  selectedCameraId: number
  mode: Mode
  frame: number
  /** 时钟走过的总帧数，胶片颗粒等每帧变化的效果用它取随机种子 */
  ticks: number
  takes: Take[]
  /** 播放模式下正在播的片段下标 */
  playIndex: number
  nextKey: number
  film: FilmSettings

  selectScene: (id: string) => void
  selectCamera: (id: number) => void
  startRecording: () => void
  playAll: () => void
  stop: () => void
  moveTake: (index: number, delta: -1 | 1) => void
  removeTake: (index: number) => void
  setFilm: (patch: Partial<FilmSettings>) => void
  /** 由 12fps 时钟调用 */
  tick: () => void
}

export const useStudio = create<State>((set, get) => ({
  selectedSceneId: scenes[0].id,
  selectedCameraId: scenes[0].cameras[0].id,
  mode: 'preview',
  frame: 0,
  ticks: 0,
  takes: [],
  playIndex: 0,
  nextKey: 1,
  film: defaultFilm,

  selectScene: (id) => {
    if (get().mode !== 'preview') return
    const scene = scenes.find((s) => s.id === id)
    if (!scene) return
    set({ selectedSceneId: id, selectedCameraId: scene.cameras[0].id, frame: 0 })
  },

  selectCamera: (id) => {
    if (get().mode !== 'preview') return
    set({ selectedCameraId: id, frame: 0 })
  },

  startRecording: () => {
    if (get().mode !== 'preview') return
    set({ mode: 'recording', frame: 0 })
  },

  playAll: () => {
    const { mode, takes } = get()
    if (mode === 'recording' || takes.length === 0) return
    set({ mode: 'playback', playIndex: 0, frame: 0 })
  },

  stop: () => {
    if (get().mode !== 'playback') return
    set({ mode: 'preview', frame: 0 })
  },

  moveTake: (index, delta) => {
    if (get().mode !== 'preview') return
    const takes = [...get().takes]
    const j = index + delta
    if (j < 0 || j >= takes.length) return
    ;[takes[index], takes[j]] = [takes[j], takes[index]]
    set({ takes })
  },

  removeTake: (index) => {
    if (get().mode !== 'preview') return
    set({ takes: get().takes.filter((_, i) => i !== index) })
  },

  setFilm: (patch) => set({ film: { ...get().film, ...patch } }),

  tick: () => {
    const s = get()
    const ticks = s.ticks + 1
    const next = s.frame + 1
    if (next < SHOT_FRAMES) {
      set({ frame: next, ticks })
      return
    }
    // 一段走完
    if (s.mode === 'preview') {
      set({ frame: 0, ticks })
    } else if (s.mode === 'recording') {
      set({
        mode: 'preview',
        frame: 0,
        ticks,
        takes: [...s.takes, { key: s.nextKey, sceneId: s.selectedSceneId, cameraId: s.selectedCameraId }],
        nextKey: s.nextKey + 1,
      })
    } else if (s.playIndex + 1 < s.takes.length) {
      set({ playIndex: s.playIndex + 1, frame: 0, ticks })
    } else {
      set({ mode: 'preview', frame: 0, ticks })
    }
  },
}))

type ShotKeys = Pick<State, 'mode' | 'takes' | 'playIndex' | 'selectedSceneId' | 'selectedCameraId'>

/** 当前镜头画面用的场景 */
export function activeSceneId(s: ShotKeys) {
  if (s.mode === 'playback') return s.takes[s.playIndex]?.sceneId ?? s.selectedSceneId
  return s.selectedSceneId
}

/** 当前镜头画面用的机位 */
export function activeCameraId(s: ShotKeys) {
  if (s.mode === 'playback') return s.takes[s.playIndex]?.cameraId ?? s.selectedCameraId
  return s.selectedCameraId
}
