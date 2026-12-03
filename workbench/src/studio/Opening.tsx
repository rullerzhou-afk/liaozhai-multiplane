// 开场：封面上的读取条 → play → 云从两边合拢盖满 → 散开。
import { useEffect, useState } from 'react'
import { LangSwitch, useT } from './i18n-ui'
import { Credits } from './Credits'
import { CLOUD_LEFT_URL, CLOUD_RIGHT_URL, COVER_URL, FILM_SONG_URL, THEME_SONG_URL, fetchOnce, filmSong, openingUrls, startBackgroundLoading, startOpening, themeSong, useStudio } from './store'

/**
 * 真的去读文件，读完一个进度走一格；歌读到能连着放算一格。
 * 只读开场和画壁要用的（封面、云、缩略图）；镜头画片等出了“入画”再在后台读（12/3 改，见 store.ts 的“预读”）。
 */
function usePreload() {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    // 从工作台回到画壁时这个组件会再挂一次，那时不用重读
    if (useStudio.getState().phase !== 'loading') return
    let alive = true
    const urls = openingUrls()
    const total = urls.length + 1
    let done = 0
    const tick = () => {
      done++
      if (alive) setProgress(done / total)
    }
    let next = 0
    const readBatch = async () => {
      while (alive && next < urls.length) {
        const url = urls[next++]
        await fetchOnce(url)
        tick()
      }
    }
    const jobs = Array.from({ length: Math.min(8, urls.length) }, readBatch)
    const songJob = new Promise<void>((resolve) => {
      const ok = () => resolve()
      themeSong.addEventListener('canplaythrough', ok, { once: true })
      themeSong.addEventListener('error', ok, { once: true })
      // 歌读得慢也不卡住开场
      window.setTimeout(ok, 8000)
      themeSong.src = THEME_SONG_URL
      themeSong.load()
      filmSong.src = FILM_SONG_URL
      filmSong.load()
    }).then(tick)
    const started = performance.now()
    Promise.all([...jobs, songJob]).then(() => {
      if (alive) startBackgroundLoading()
      // 读得太快时也让读取条露一下面
      const wait = Math.max(0, 900 - (performance.now() - started))
      window.setTimeout(() => {
        if (alive && useStudio.getState().phase === 'loading') useStudio.setState({ phase: 'ready' })
      }, wait)
    })
    return () => {
      alive = false
    }
  }, [])
  return progress
}

/**
 * 云：左右各两团，前面一对、后面一对（后面的更大、更暗、慢半拍），合拢时叠在一起盖满画面，散开时各回各边。
 * 后面再衬一层深蓝，补住万一没盖住的缝。
 */
const CLOUDS: { side: 'l' | 'r'; depth: 'back' | 'front'; delay: number }[] = [
  { side: 'l', depth: 'back', delay: 0 },
  { side: 'r', depth: 'back', delay: 60 },
  { side: 'l', depth: 'front', delay: 220 },
  { side: 'r', depth: 'front', delay: 280 },
]

export function Opening() {
  const phase = useStudio((s) => s.phase)
  const progress = usePreload()
  const tr = useT()
  if (phase === 'studio') return null
  const showCover = phase === 'loading' || phase === 'ready' || phase === 'clouds'
  return (
    <div className={`op op-${phase} op-lang-${tr.lang}`}>
      {showCover && (
        <div className="op-cover">
          <div className="op-cover-img" style={{ backgroundImage: `url(${COVER_URL})` }} />
          <div className="op-veil" />
          <div className="op-title">
            <h1>画壁</h1>
            <p>The Painted Wall</p>
          </div>
          {/* 鹿鹿 12/2：还是放在画面中间；字下面衬深色底，压在画上也看得清 */}
          {phase === 'ready' && (
            <button className="op-play" onClick={startOpening} aria-label={tr.t('enter')}>
              <span className="op-play-ring">
                <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
                  <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
                </svg>
              </span>
              <span className="op-play-text">{tr.t('enter')}</span>
            </button>
          )}
          <div className="op-lang">
            <LangSwitch />
          </div>
          <Credits line className="op-credits" />
          {phase === 'loading' && (
            <div className="op-load">
              <div className="op-bar">
                <i style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
              <span>
                {tr.t('loading')} {Math.round(progress * 100)}%
              </span>
            </div>
          )}
        </div>
      )}
      <div className="op-sky" aria-hidden>
        <div className="op-backing" />
        {CLOUDS.map((c, i) => (
          <div key={i} className={`op-cloud op-cloud-${c.side} op-cloud-${c.depth}`} style={{ transitionDelay: `${c.delay}ms` }}>
            <img src={c.side === 'l' ? CLOUD_LEFT_URL : CLOUD_RIGHT_URL} alt="" />
          </div>
        ))}
      </div>
    </div>
  )
}
