// 第 28 镜 · 锁链拖过石地（样片 0:69.875–0:70.917，25 格）。接第 27 镜他在石台挡风，接第 29 镜她睁眼。
// 锁链从画面右上角甩进来，扫过石地，最后差不多横着落在地上，链环一路往左滑。固定机位。
// 层：石台 → 锁链（逐格换图，一拍二，每秒 12 张）。锁链是一条笔直的长锁链，烘图脚本按样片每个姿势量出来的线弯过去。
import data from '../data/s28-chain.json'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, type Box } from './kit'
const dir = dirOf('s28-chain')
const L = data.layers
const chain = L.chain
export const s28Chain: FilmShot = {
  id: 's28-chain',
  number: 28,
  name: '锁链拖过石地',
  note: '锁链从右上角甩进来扫过石地，落在地上往左拖。锁链按样片每个姿势量出来的线，把一条笔直的锁链逐格弯过去（一拍二），链环沿着线往左滑。',
  ref: { start: 69.875, end: 70.917 },
  frames: 25,
  camera: () => FULL,
  breakdownView: { position: [150, 60, 170], target: [0, -10, 5] },
  layers: [
    plate(dir, 'plate', '石台', L.plate.file, L.plate.box as Box, 0),
    {
      id: 'chain',
      name: '锁链（逐格换图）',
      kind: 'sequence',
      frames: frameUrls(dir, chain.dir, chain.count),
      fps: chain.fps,
      start: 0,
      motionLabel: '一拍二，11 个姿势',
      // 锁链贴着地面，离石台很近
      ...at(chain.box as Box, 2),
    },
  ],
}
