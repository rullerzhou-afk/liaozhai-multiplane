// 整片 v6 的镜头清单：镜号、起止秒、中英文名、属于哪一段。
// 镜号沿用拆层清单的编号。第 8 镜并入第 7 镜；第 16–22 镜使用确认的带歌剪辑。
import { filmShots } from '../film/shots'
import type { FilmShot } from '../film/types'

export const FILM_SECONDS = 138.54

export type ChapterId = 'temple' | 'entry' | 'world' | 'guardian' | 'waking'
export const CHAPTERS: { id: ChapterId; en: string; zh: string }[] = [
  { id: 'temple', en: 'The temple', zh: '进寺' },
  { id: 'entry', en: 'Into the painting', zh: '入画' },
  { id: 'world', en: 'The painted world', zh: '画中' },
  { id: 'guardian', en: 'The golden guardian', zh: '金甲使者' },
  { id: 'waking', en: 'Waking', zh: '梦醒' },
]

export interface Slot {
  number: number
  start: number
  end: number
  en: string
  zh: string
  chapter: ChapterId
  /** 已经拆成画片的镜头；没有就先放整片视频占位 */
  shot?: FilmShot
  /** 原片画面挪到别的乐句时，指定它在原视频中的起点。 */
  sourceStart?: number
}

const RAW: [number, number, ChapterId, string, string, number?][] = [
  [1, 0, 'temple', '脚步走过草地', 'Footsteps through the grass'],
  [2, 2.0, 'temple', '背影走向山顶寺庙', 'Climbing to the temple'],
  [3, 7.708, 'temple', '殿门打开', 'The hall doors open'],
  [4, 10.25, 'temple', '空殿佛像供桌', 'The empty hall'],
  [5, 11.583, 'temple', '拿起油灯', 'He takes up the lamp'],
  [6, 13.33, 'temple', '举灯走过红柱', 'Past the red pillar'],
  [7, 14.9, 'temple', '举灯照壁画', 'Lamp along the mural'],
  [9, 21.29, 'temple', '他仰脸看呆了', 'He looks up, spellbound'],
  [10, 23.583, 'temple', '含光脸特写', 'Hanguang, close-up'],
  [11, 26.583, 'temple', '壁画全景，举灯的背影', 'The whole mural'],
  [12, 691 / 24, 'temple', '火苗被风吹倒', 'The flame bends in the wind'],
  [13, 727 / 24, 'temple', '侧身护灯', 'Shielding the lamp'],
  [14, 775 / 24, 'temple', '她笑了', 'She smiles'],
  [15, 34.0, 'entry', '莲花盛开，花心长出世界', 'A world opens in the lotus'],
  [16, 958 / 24, 'entry', '卷云合拢', 'The clouds close'],
  [17, 41.0, 'entry', '他站在云上', 'Standing on the clouds'],
  [18, 1068 / 24, 'entry', '她从云里飞来', 'She flies in'],
  [19, 1108 / 24, 'entry', '两只手握住', 'Hands clasp'],
  [20, 1148 / 24, 'entry', '双人飞天', 'Flying hand in hand'],
  [21, 1294 / 24, 'entry', '回眸，花瓣飞过', 'She looks back as petals sweep past'],
  [22, 1351 / 24, 'entry', '云里嵌戏', 'Four scenes in the clouds'],
  [23, 1495 / 24, 'world', '同伴们偷笑', 'Her friends giggle'],
  [24, 1555 / 24, 'world', '松手', 'Hands part'],
  [25, 1577 / 24, 'world', '走进红帷幕', 'Behind the red curtain'],
  [26, 1610 / 24, 'world', '帷幕里梳头', 'Combing her hair'],
  [27, 68.21, 'guardian', '变天', 'The sky turns'],
  [28, 70.92, 'guardian', '锁链拖过石地', 'A chain drags over stone'],
  [29, 71.83, 'guardian', '她睁眼', 'Her eyes open'],
  [30, 72.6, 'guardian', '使者的靴子', 'The guardian’s boots'],
  [31, 73.12, 'guardian', '使者低头往下盯', 'The guardian looks down'],
  [32, 75.46, 'guardian', '从长廊俯看他', 'Seen from the gallery'],
  [33, 76.58, 'guardian', '她的手推过来', 'Her hand on his shoulder'],
  [34, 1874 / 24, 'guardian', '脚下的云散开', 'The clouds give way'],
  [35, 1918 / 24, 'guardian', '墙裂开', 'The wall splits'],
  [36, 1967 / 24, 'guardian', '黑里坠落', 'Falling through the dark'],
  [37, 2051 / 24, 'guardian', '莲花合上', 'The lotus closes'],
  [38, 87.2, 'waking', '全黑', 'Darkness'],
  [39, 88.5, 'waking', '灯亮起，他趴在殿里', 'The lamp relights'],
  [40, 2251 / 24, 'waking', '手指收拢', 'His fingers curl'],
  [41, 2312 / 24, 'waking', '撑起、抬头', 'He pushes himself up'],
  [42, 2355 / 24, 'waking', '跪起端灯', 'Kneeling, lamp in hand'],
  [43, 2407 / 24, 'waking', '灯沿着她往上照', 'The lamp climbs the wall'],
  [44, 105.75, 'waking', '他愣住了', 'He stares'],
  [45, 108.92, 'waking', '大殿远景', 'The hall, from far back'],
  [46, 113.0, 'waking', '站在壁画前', 'Before the mural'],
  [47, 117.37, 'waking', '她流泪', 'A tear'],
  [48, 2896 / 24, 'waking', '泪落到他脚边', 'The tear falls'],
  [49, 125.42, 'waking', '花苞微微开', 'The bud stirs'],
  [50, 129.6, 'waking', '幻由人生', 'Illusion is born of the mind'],
]

const layered = new Map(filmShots.map((s) => [s.number, s]))

export const SLOTS: Slot[] = RAW.map(([number, start, chapter, zh, en, sourceStart], i) => {
  const shot = layered.get(number)
  const next = RAW[i + 1]
  const nextShot = next && layered.get(next[0])
  return {
    number,
    chapter,
    zh,
    en,
    // 第 48 镜从同一张长壁画的中段接着拍，墙上的两个入口都保留。
    shot: number === 48 ? layered.get(47) : shot,
    sourceStart,
    start: shot ? shot.ref.start : start,
    // 这一镜到下一镜开头为止；下一镜拆好了就用它自己写的开头
    end: next ? (nextShot ? nextShot.ref.start : next[1]) : FILM_SECONDS,
  }
})

export const LAYERED_COUNT = SLOTS.filter((s) => s.shot).length

export function slotAt(time: number): Slot {
  for (let i = SLOTS.length - 1; i >= 0; i--) if (time >= SLOTS[i].start - 1e-6) return SLOTS[i]
  return SLOTS[0]
}
export const slotByNumber = (n: number) => SLOTS.find((s) => s.number === n) ?? SLOTS[0]

export const referenceTime = (slot: Slot, time: number) => time + ((slot.sourceStart ?? slot.start) - slot.start)
