import data from '../data/s13-guard-lamp.json'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, type Box } from './kit'

const dir = dirOf('s13-guard-lamp')
export const s13GuardLamp: FilmShot = {
  id: 's13-guard-lamp',
  number: 13,
  name: '侧身护灯',
  note: '火苗被风压向左边。书生弓背收灯，左手向前一送，翻腕立掌，掌心拢住风后火苗才直起来。',
  frames: data.slot[1] - data.slot[0],
  ref: { start: data.slot[0] / 24, end: data.slot[1] / 24 },
  camera: () => FULL,
  breakdownView: { position: [142, 66, 165], target: [0, -3, 7] },
  layers: [
    plate(dir, 'hall', '暗处的殿墙', 'night-back-sr-v2.webp', [0, 0, 2560, 1440], 0),
    plate(dir, 'mural', '壁画边沿', 'mural-edge-original-hands-v2-sr-v2.webp', [1488, 0, 2560, 1440], 3),
    {
      id: 'scholar', name: '弓背护灯的书生', kind: 'sequence', frames: frameUrls(dir, 'scholar-v3-sr-v2', data.count),
      fps: 12, start: 0, ...at(data.scholar as Box, 12),
    },
    {
      id: 'flame', name: '迎风伏低的火苗', kind: 'sequence', frames: frameUrls(dir, 'flame', data.count),
      fps: 12, start: 0, ...at(data.flame as Box, 13),
    },
  ],
}
