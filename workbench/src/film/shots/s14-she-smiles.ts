// 第 14 镜 · 她笑（样片 0:32.292–0:34.000，1.7 秒）。
// 切回壁画上的含光：她拈着莲花，嘴角慢慢往上弯。固定机位。
// 沿用第 7 镜的灯光遮片和壁画尺度，换上额纹修正的底片，摄影机停在她脸前。
// 微笑是一小块纸片（眼睛、眉毛、嘴），盖在壁画上，0.55 秒起慢慢显出来。
import { asset } from '../../scene/actors'
import data from '../data/s14-she-smiles.json'
import { cameraForView, placeBox } from '../geometry'
import type { FilmShot } from '../types'
import { after, hex } from './kit'
import { MURAL_CANVAS, lampOnMuralLayers } from './s07-lamp-on-mural'
const [CX, CY, VW] = data.view
const CAM = cameraForView(MURAL_CANVAS, CX, CY, VW)
const S = data.shade
const smile = data.layers.smile
// 遮片的亮圈中心按样片拟合在画面 (0.55, 1.0)（下边正中偏右）：共用那一套是按火苗位置加偏移算的，这里火苗放在画面正中，偏移 (0.05, 0.5)
const set = lampOnMuralLayers(
  () => CAM,
  () => [0.5, 0.5],
  {
    mural: { url: asset('layers/s07-lamp-on-mural/mural-original-hands-v2.webp'), canvas: MURAL_CANVAS, name: '拈花含光壁画' },
    lightOffset: [S.center[0] - 0.5, 1 - S.center[1] - 0.5], lightRadius: S.radius,
    lightSoft: S.soft, lit: hex(S.lit), dark: hex(S.dark), pillar: false,
  },
).filter((l) => l.id !== 'hand')
export const s14SheSmiles: FilmShot = {
  id: 's14-she-smiles',
  number: 14,
  name: '她笑',
  note: '含光额间一滴金纹，下缀小圆点。她拈着莲花，灯光里眉眼微动，嘴角慢慢扬起。',
  ref: { start: 775 / 24, end: 34 },
  frames: 41,
  camera: () => CAM,
  layers: [
    set[0],
    {
      id: 'smile',
      name: '微笑（眼睛、眉毛、嘴）',
      kind: 'plate',
      url: asset(`layers/s14-she-smiles/${smile.file}`),
      motionLabel: '0.55 秒起慢慢显出来',
      motion: (t) => ({ opacity: after(t, 0.55, 0.6) }),
      ...placeBox(MURAL_CANVAS, smile.box_band as [number, number, number, number], 0.1, CAM),
    },
    ...set.slice(1),
  ],
}
