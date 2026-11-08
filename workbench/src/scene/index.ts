import { halfExtent } from '../shots/geometry'
import { SHOT_FRAMES } from '../shots/constants'
import { dream } from './dream'
import { templeAfter, templeBefore } from './temple'
import type { SceneDef, ShotPreset } from './types'

/** 按故事顺序排列；用户可以任意组合 */
export const scenes: SceneDef[] = [templeBefore, dream, templeAfter]

export function sceneById(id: string): SceneDef {
  const s = scenes.find((x) => x.id === id)
  if (!s) throw new Error(`没有场景 ${id}`)
  return s
}

export function shotOf(sceneId: string, cameraId: number): { scene: SceneDef; preset: ShotPreset } {
  const scene = sceneById(sceneId)
  const preset = scene.cameras.find((c) => c.id === cameraId)
  if (!preset) throw new Error(`${scene.name} 没有 ${cameraId} 号机位`)
  return { scene, preset }
}

/** 检查每个机位每一帧的取景是否落在最远那张背景之内，返回越界的帧 */
export function findOutOfBounds(): string[] {
  const issues: string[] = []
  for (const scene of scenes) {
    const back = scene.layers[0]
    for (const cam of scene.cameras) {
      for (let f = 0; f < SHOT_FRAMES; f++) {
        const c = cam.evaluate(f).camera
        const { halfWidth, halfHeight } = halfExtent(c.z - back.z)
        const eps = 0.5
        if (
          c.x - halfWidth < back.x - back.width / 2 - eps ||
          c.x + halfWidth > back.x + back.width / 2 + eps ||
          c.y - halfHeight < back.y - back.height / 2 - eps ||
          c.y + halfHeight > back.y + back.height / 2 + eps
        ) {
          issues.push(`${scene.name} 机位 ${cam.id} 第 ${f + 1} 帧`)
        }
      }
    }
  }
  return issues
}

/** 用到的全部贴图，预加载用 */
export const allTextureUrls = (actorFrames: string[]) => [
  ...new Set([...scenes.flatMap((s) => s.layers.map((l) => l.url)), ...actorFrames]),
]
