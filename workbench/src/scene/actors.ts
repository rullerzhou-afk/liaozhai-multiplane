export const asset = (rel: string) => `${import.meta.env.BASE_URL}assets/${rel}`

/**
 * 朱孝廉纸片：帧图 720 × 1280，人物身高 1058 像素记为 170 cm，每像素约 0.1607 cm。
 * 脚底在第 1198 行，距纸片底边 82 像素，即 13.2 cm。
 */
export const zhu = {
  frames: Array.from({ length: 14 }, (_, i) =>
    asset(`motion/zhu-xiaolian-side-walk-v1/cutout-v2/frames/walk-${String(i).padStart(2, '0')}.png`),
  ),
  width: 115.7,
  height: 205.7,
  footOffset: 13.2,
  /** 寺庙里离墙的距离与脚底高度 */
  z: 40,
  footY: 48,
  /** 双脚并拢、适合站立的一帧 */
  standPose: 6,
  /** 着地那只脚每帧后移约 45 像素，人物按此速度前进，脚就不打滑 */
  stridePerFrame: 7.2,
}

export const walkPose = (frame: number) => frame % zhu.frames.length
