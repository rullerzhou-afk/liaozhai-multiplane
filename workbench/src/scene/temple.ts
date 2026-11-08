// 寺庙：入画前、出画后两个状态。墙在 z = 0。
import { lerp, smoothstep } from '../shots/geometry'
import { SHOT_FRAMES } from '../shots/constants'
import { asset, walkPose, zhu } from './actors'
import type { Layer, SceneDef } from './types'

/** 寺庙背景空板（试做稿）：原图 1448 × 1086，按宽 800 cm 摆放，每像素 0.5525 cm */
const templeWall: Layer = {
  id: 'temple-wall',
  name: '寺庙背景空板',
  url: asset('scenes/temple-interior-bgplate-no-scholar-v1-draft.png'),
  width: 800,
  height: 600,
  x: 0,
  y: 300,
  z: 0,
}

export const templeBefore: SceneDef = {
  id: 'temple-before',
  name: '寺庙 · 入画前',
  note: '朱孝廉在寺里看壁画，画上的含光还是垂发。',
  layers: [templeWall],
  cameras: [
    {
      id: 1,
      name: '全景',
      move: '固定',
      note: '摄影机不动，朱孝廉从左边走进画面。',
      evaluate: (f) => ({
        camera: { x: 0, y: 230, z: 600 },
        actor: { x: -420 + f * zhu.stridePerFrame, pose: walkPose(f) },
      }),
    },
    {
      id: 2,
      name: '缓推入画',
      move: '推',
      note: '从全景缓缓推向壁画上的含光，朱孝廉站在左侧望着壁画。',
      evaluate: (f) => {
        const t = smoothstep(f / (SHOT_FRAMES - 1))
        return {
          camera: { x: lerp(45, 135, t), y: lerp(240, 252, t), z: lerp(540, 400, t) },
          actor: { x: -230, pose: zhu.standPose },
        }
      },
    },
    {
      id: 3,
      name: '横向跟拍',
      move: '移',
      note: '摄影机跟着朱孝廉同速横移，背景从他身后滑过。',
      evaluate: (f) => {
        const camX = -150 + f * zhu.stridePerFrame
        return {
          camera: { x: camX, y: 140, z: 360 },
          actor: { x: camX - 30, pose: walkPose(f) },
        }
      },
    },
  ],
}

export const templeAfter: SceneDef = {
  id: 'temple-after',
  name: '寺庙 · 出画后',
  note: '朱孝廉回到画外，画上的含光已经盘起头发。',
  placeholder: '盘发版壁画还没画，暂用入画前的背景，壁画仍是垂发。',
  layers: [{ ...templeWall, id: 'temple-wall-after', name: '寺庙背景空板（盘发版待画）' }],
  cameras: [
    {
      id: 1,
      name: '拉·出画',
      move: '拉',
      note: '从壁画上的含光缓缓拉回全景，朱孝廉站在左侧。',
      evaluate: (f) => {
        const t = smoothstep(f / (SHOT_FRAMES - 1))
        return {
          camera: { x: lerp(135, 0, t), y: lerp(252, 230, t), z: lerp(400, 600, t) },
          actor: { x: -230, pose: zhu.standPose },
        }
      },
    },
    {
      id: 2,
      name: '壁画特写',
      move: '固定',
      note: '摄影机停在含光上半身，看清头发的变化。',
      evaluate: () => ({ camera: { x: 130, y: 330, z: 260 } }),
    },
    {
      id: 3,
      name: '全景',
      move: '固定',
      note: '摄影机不动，朱孝廉站在壁画前。',
      evaluate: () => ({
        camera: { x: 0, y: 230, z: 600 },
        actor: { x: -230, pose: zhu.standPose },
      }),
    },
  ],
}
