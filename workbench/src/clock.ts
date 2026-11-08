import { useEffect } from 'react'
import { findOutOfBounds } from './scene'
import { FPS } from './shots/geometry'
import { defaultFilm, useStudio } from './store'

/** 12fps 时钟：按真实时间累计，掉帧时补走，保证每帧 1/12 秒 */
export function useClock() {
  useEffect(() => {
    if (import.meta.env.DEV) {
      // 仅开发模式：检查取景越界，结果挂在 window 上供截图脚本读取
      const issues = findOutOfBounds()
      ;(window as unknown as { __boundsIssues: string[] }).__boundsIssues = issues
      if (issues.length) console.error('取景越出画片：', issues)

      // 仅开发模式：?still=场景,机位,帧[,film] 定格在某一帧，供截图检查；带 film 时打开老电影效果
      const still = new URLSearchParams(location.search).get('still')
      if (still) {
        const [sceneId, cam, frame, film] = still.split(',')
        useStudio.setState({
          selectedSceneId: sceneId,
          selectedCameraId: Number(cam),
          frame: Number(frame),
          ticks: Number(frame),
          film: { ...defaultFilm, enabled: film === 'film' },
        })
        return
      }
    }
    const step = 1000 / FPS
    let last = performance.now()
    let acc = 0
    let raf = 0
    const loop = (now: number) => {
      acc += now - last
      last = now
      // 切到后台再回来时不要一口气补很多帧
      if (acc > step * 4) acc = step
      while (acc >= step) {
        useStudio.getState().tick()
        acc -= step
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
}
