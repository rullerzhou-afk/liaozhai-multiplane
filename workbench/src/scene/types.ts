// 场景、画片与机位的数据结构。单位：厘米。画片都朝 +z 摆放，摄影机在 z > 0 处朝 -z 拍。

export interface Vec3 {
  x: number
  y: number
  z: number
}

/** 一张画片 */
export interface Layer {
  id: string
  name: string
  url: string
  width: number
  height: number
  x: number
  y: number
  z: number
}

export interface ShotState {
  /** 摄影机位置；视线始终朝 -z，与画片垂直 */
  camera: Vec3
  /** 朱孝廉纸片；没有就不画 */
  actor?: { x: number; pose: number }
}

export interface ShotPreset {
  id: number
  name: string
  move: string
  note: string
  evaluate: (frame: number) => ShotState
}

export interface SceneDef {
  id: string
  name: string
  /** 场景说明，显示在机位面板 */
  note: string
  /** 占位说明；有值时界面标出“占位”，不当作正式镜头 */
  placeholder?: string
  /** 从远到近排列，第一张是最远的整幅背景 */
  layers: Layer[]
  cameras: ShotPreset[]
}
