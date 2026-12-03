import { create } from 'zustand'
import { filmShotById, filmShots } from './shots'

interface FilmState {
  shotId: string
  /** 当前格（24 格一秒） */
  frame: number
  playing: boolean
  /** 拆解视图里是否放大层距 */
  spread: boolean
  selectShot: (id: string) => void
  setFrame: (f: number) => void
  setPlaying: (p: boolean) => void
  setSpread: (s: boolean) => void
}

export const useFilm = create<FilmState>((set) => ({
  // ?shot=镜头 id 可以直接打开某一镜
  shotId: filmShotById(new URLSearchParams(location.search).get('shot') ?? filmShots[0].id).id,
  frame: 0,
  playing: false,
  spread: true,
  selectShot: (id) => set({ shotId: id, frame: 0 }),
  setFrame: (f) => set({ frame: f }),
  setPlaying: (p) => set({ playing: p }),
  setSpread: (s) => set({ spread: s }),
}))
