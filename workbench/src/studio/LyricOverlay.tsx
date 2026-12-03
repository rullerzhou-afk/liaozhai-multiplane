// 镜头画面上的题签：叠在画面最上面的一张透明画布，跟着播放头换句、淡入淡出。
// 关了小眼睛就不画；“只看片”放整部短片，题签照常都在。
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLang } from './i18n'
import { LYRIC_EN, LYRIC_ZH, LYRIC_FONT_LOADS, drawLyric, lyricAt } from './lyrics'
import { useStudio } from './store'

/**
 * 题签的两款字体载好以后重画一次。
 * 它们只在画布上用，页面上没有元素引用，浏览器不会自己去下载，所以要点名载入。
 */
export function useFontsReady() {
  const [n, setN] = useState(0)
  useEffect(() => {
    let alive = true
    const fonts = document.fonts
    if (!fonts) return
    Promise.all(LYRIC_FONT_LOADS.map((f) => fonts.load(f, '画x').catch(() => [])))
      .then(() => fonts.ready)
      .then(() => alive && setN((v) => v + 1))
    return () => {
      alive = false
    }
  }, [])
  return n
}

export function LyricOverlay() {
  const time = useStudio((s) => s.time)
  const cinema = useStudio((s) => s.cinema)
  const hidden = useStudio((s) => s.hidden)
  const lang = useLang((s) => s.lang)
  const now = lyricAt(time)
  const withEn = lang === 'en'
  const showZh = cinema || !hidden.includes(LYRIC_ZH)
  const showEn = withEn && (cinema || !hidden.includes(LYRIC_EN))
  const ref = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const fonts = useFontsReady()

  useLayoutEffect(() => {
    const el = ref.current!
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      setSize((old) => (Math.abs(old.w - r.width) < 0.5 && Math.abs(old.h - r.height) < 0.5 ? old : { w: r.width, h: r.height }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // 只在换句、换角、改大小、开关小眼睛时重画；淡入淡出用透明度
  const key = now ? `${now.index}|${now.spot}` : ''
  useLayoutEffect(() => {
    const c = ref.current!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.max(1, Math.round(size.w * dpr))
    c.height = Math.max(1, Math.round(size.h * dpr))
    if (!now || !size.w) return
    const ctx = c.getContext('2d')!
    drawLyric(ctx, c.width, c.height, now.lyric, now.spot, { zh: showZh, en: showEn, withEn })
    // now 每格都会变，依赖里只放 key
  }, [key, size, showZh, showEn, withEn, fonts])

  return <canvas ref={ref} className="st-lyric" style={{ opacity: now ? now.alpha : 0 }} aria-hidden />
}
