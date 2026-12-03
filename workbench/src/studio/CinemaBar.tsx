// 只看片（全屏）时的控制条：播放、整片进度条、时间、静音、回到摄影台。
// 鼠标停 2.5 秒、而且正在播时就收起来，连鼠标一起藏；暂停时一直露着。点画面本身也能播停。
import { useEffect, useRef, useState } from 'react'
import { FILM_FPS } from '../film/types'
import { useCopy } from './copy'
import { useT } from './i18n'
import { FILM_SECONDS } from './slots'
import { setMuted, useNow, useStudio } from './store'

const clock = (sec: number) => {
  const s = Math.floor(sec + 1e-6)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function useIdle(ms: number) {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let timer = 0
    const wake = () => {
      setIdle(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setIdle(true), ms)
    }
    wake()
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const
    events.forEach((e) => window.addEventListener(e, wake))
    return () => {
      window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, wake))
    }
  }, [ms])
  return idle
}

export function CinemaBar() {
  const tr = useT()
  const c = useCopy()
  const playing = useStudio((s) => s.playing)
  const muted = useStudio((s) => s.muted)
  const now = useNow()
  const hidden = useIdle(2500) && playing
  useEffect(() => {
    document.body.classList.toggle('cb-idle', hidden)
    return () => document.body.classList.remove('cb-idle')
  }, [hidden])

  // 拖进度条时先停，松手后如果原来在播就接着播
  const track = useRef<HTMLDivElement>(null)
  const resume = useRef(false)
  const seek = (clientX: number) => {
    const r = track.current!.getBoundingClientRect()
    const u = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    useStudio.getState().setTime(Math.round(u * FILM_SECONDS * FILM_FPS) / FILM_FPS)
  }
  const toggle = () => useStudio.getState().setPlaying(!useStudio.getState().playing)

  return (
    <>
      <div className="cb-hit" onClick={toggle} aria-hidden />
      <div className={hidden ? 'cb hide' : 'cb'}>
        <div
          ref={track}
          className="cb-track"
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(FILM_SECONDS)}
          aria-valuenow={Math.round(now.time)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            resume.current = useStudio.getState().playing
            if (resume.current) useStudio.getState().setPlaying(false)
            seek(e.clientX)
          }}
          onPointerMove={(e) => {
            if (e.buttons & 1) seek(e.clientX)
          }}
          onPointerUp={() => {
            if (resume.current) useStudio.getState().setPlaying(true)
            resume.current = false
          }}
        >
          <div className="cb-rail">
            <i style={{ width: `${(now.time / FILM_SECONDS) * 100}%` }} />
          </div>
          <b style={{ left: `${(now.time / FILM_SECONDS) * 100}%` }} />
        </div>
        <div className="cb-row">
          <button className="cb-btn cb-play" onClick={toggle} aria-label={playing ? tr.t('pause') : tr.t('play')}>
            {playing ? (
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
            )}
          </button>
          <span className="cb-time">{clock(now.time)} / {clock(FILM_SECONDS)}</span>
          <span className="cb-shot">
            {tr.f.shotNo(now.slot.number)} · {tr.lang === 'zh' ? now.slot.zh : now.slot.en}
          </span>
          <span className="cb-gap" />
          <button className="cb-btn" onClick={() => setMuted(!muted)} aria-label={muted ? c.unmute : c.mute} title={muted ? c.unmute : c.mute}>
            {muted ? (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
            )}
          </button>
          <button className="cb-btn cb-back" onClick={() => useStudio.setState({ cinema: false })}>
            {c.backToStand} <kbd>Esc</kbd>
          </button>
        </div>
      </div>
    </>
  )
}
