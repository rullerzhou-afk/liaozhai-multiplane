import data from '../data/s41-scholar-rises.json'
import type { FilmShot } from '../types'
import { FULL, at, dirOf, frameUrls, plate, type Box } from './kit'

const dir = dirOf('s41-scholar-rises')

export const s41ScholarRises: FilmShot = {
  id: 's41-scholar-rises',
  number: 41,
  name: '书生撑起抬头',
  note: '书生的双手还撑在画外。肩背先起来，头随后抬起，目光落向画面右下方的灯。',
  frames: data.slot[1] - data.slot[0],
  ref: { start: data.slot[0] / 24, end: data.slot[1] / 24 },
  camera: () => FULL,
  breakdownView: { position: [142, 66, 165], target: [0, -3, 7] },
  layers: [
    plate(dir, 'mural', '殿内壁画的墙裙', 'mural.webp', [0, 0, 2560, 1440], 0),
    {
      id: 'scholar', name: '撑地抬头的书生', kind: 'sequence', frames: frameUrls(dir, 'scholar-v2-sr-v2', data.count),
      fps: 12, start: 0, ...at(data.scholar as Box, 15),
    },
  ],
}
