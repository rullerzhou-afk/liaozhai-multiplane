// 画中仙境（占位）：暂用仙境远景定稿整张图。图里已画有朱孝廉和含光，所以不叠人物纸片，只做摄影机运动。
import { lerp, smoothstep } from '../shots/geometry'
import { SHOT_FRAMES } from '../shots/constants'
import { asset } from './actors'
import type { SceneDef } from './types'

/** 原图 1672 × 941，按宽 1600 cm 摆放，每像素约 0.957 cm */
export const dream: SceneDef = {
  id: 'dream',
  name: '画中仙境',
  note: '朱孝廉进到画里，沿着长廊走。',
  placeholder: '仙境还没拆层，暂用远景定稿整张图，只看摄影机运动；图里的人物是画上去的，不会走。',
  layers: [
    {
      id: 'dream-wide',
      name: '仙境远景（整张）',
      url: asset('scenes/painted-world-fairyland-wide-final.png'),
      width: 1600,
      height: 900.5,
      x: 0,
      y: 450,
      z: 0,
    },
  ],
  cameras: [
    {
      id: 1,
      name: '远景',
      move: '固定',
      note: '摄影机不动，看整片仙境。',
      evaluate: () => ({ camera: { x: 0, y: 450, z: 1230 } }),
    },
    {
      id: 2,
      name: '沿廊横移',
      move: '移',
      note: '摄影机沿长廊从左往右平移。',
      evaluate: (f) => ({ camera: { x: lerp(-380, 380, f / (SHOT_FRAMES - 1)), y: 400, z: 600 } }),
    },
    {
      id: 3,
      name: '推向二人',
      move: '推',
      note: '从远景推向廊下的朱孝廉和含光。',
      evaluate: (f) => {
        const t = smoothstep(f / (SHOT_FRAMES - 1))
        return { camera: { x: lerp(0, -215, t), y: lerp(450, 330, t), z: lerp(1150, 380, t) } }
      },
    },
  ],
}
