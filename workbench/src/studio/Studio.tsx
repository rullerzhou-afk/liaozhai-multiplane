// 整页：开场和画壁盖在上面；下面是工作台，两个画面（镜头画面、多层摄影台）加轨道。
// 从画壁选一镜，直接打开工作台。
import { memo, Suspense, useEffect, useMemo, useRef } from 'react'
import { useTexture } from '@react-three/drei'
import { layerTextureUrl, preloadImages } from '../film/images'
import { WarmPainting } from '../film/layers'
import { ShotView } from '../film/views'
import { FILM_FPS } from '../film/types'
import { LangSwitch, useT } from './i18n-ui'
import { Opening } from './Opening'
import { Stage } from './Stage'
import { Tracks } from './Tracks'
import { Wall } from './Wall'
import { SLOTS, referenceTime } from './slots'
import { FILM_VIDEO_URL, REVEAL_DEMO, endReveal, filmVideo, replayReveal, runClock, useNow, useStudio } from './store'
import { CinemaBar } from './CinemaBar'
import { Credits } from './Credits'
import { useCopy } from './copy'
import { Tour, TourButton } from './Tour'
import { LyricOverlay } from './LyricOverlay'
import { usePhone } from './phone'

function useKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useStudio.getState()
      if (s.phase !== 'studio') return
      // 拆开演示时按任何键都是跳过
      if (s.revealing) {
        e.preventDefault()
        endReveal()
        return
      }
      if (e.key === ' ') {
        e.preventDefault()
        s.setPlaying(!s.playing)
      } else if (e.key === 'Escape') {
        useStudio.setState({ cinema: false })
      } else if (e.key === 'ArrowLeft' && !s.playing) {
        s.setTime(s.time - 1 / FILM_FPS)
      } else if (e.key === 'ArrowRight' && !s.playing) {
        s.setTime(s.time + 1 / FILM_FPS)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** 最近看过的那一个拆好的镜头：放视频占位时，画片的画布留着不拆，切回来不用重新加载 */
const firstLayered = SLOTS.find((s) => s.shot)!.shot!

// Keep the incoming cloud windows painted in both viewports through the petal wipe.
const cloudWindowsIndex = SLOTS.findIndex((slot) => slot.number === 22)
const cloudWindows = SLOTS[cloudWindowsIndex].shot!
const afterCloudWindows = SLOTS[cloudWindowsIndex + 1]?.shot
const cloudWindowsStill = {
  ...cloudWindows,
  layers: cloudWindows.layers.map((layer) => layer.kind === 'sequence' ? { ...layer, frames: layer.frames.slice(0, 1) } : layer),
}
const StudioCamera = memo(ShotView)

// Both the camera monitor and the 3D stand need their own GPU upload.
const openingPaintings = SLOTS.filter((slot) => slot.number === 2 || slot.number === 7)
  .flatMap(({ number, shot }) => (shot?.layers ?? []).flatMap((layer) =>
    layer.kind === 'plate' || layer.kind === 'cloud' ? [{ number, url: layer.url }] : [],
  ))

export function Studio() {
  useEffect(() => runClock(), [])
  useKeys()
  const tr = useT()
  const title = tr.t('filmTitle')
  useEffect(() => {
    document.documentElement.lang = tr.lang === 'zh' ? 'zh-CN' : 'en'
    document.title = title
  }, [tr.lang, title])
  const phase = useStudio((s) => s.phase)
  const cinema = useStudio((s) => s.cinema)
  const spreadOn = useStudio((s) => s.spread)
  const now = useNow()
  const shot = now.slot.shot
  const coverPaintings = phase === 'loading' || phase === 'ready' || phase === 'wall'
    ? openingPaintings.filter((p) => phase === 'wall' || p.number >= now.slot.number).map(({ url }) => (
      <Suspense key={url} fallback={null}><WarmPainting url={url} /></Suspense>
    ))
    : null
  // 进下一镜前把画片解码好，原片占位也先停到入点。
  const playing = useStudio((s) => s.playing)
  const buffering = useStudio((s) => s.buffering)
  useEffect(() => {
    if (phase !== 'ready' && (phase !== 'studio' || !playing)) return
    const next = SLOTS[SLOTS.indexOf(now.slot) + 1]
    if (!next) return
    if (!next.shot && now.slot.shot && filmVideo.el) {
      filmVideo.el.currentTime = referenceTime(next, next.start)
    }
    for (const layer of next.shot?.layers ?? []) {
      const texture = layerTextureUrl(layer)
      if (texture) useTexture.preload(texture)
      else if (layer.kind === 'sequence') preloadImages(layer.frames)
    }
  }, [phase, playing, now.slot])
  const lastShot = useRef(firstLayered)
  const inCloudWindows = shot === cloudWindows
  if (shot && !inCloudWindows) lastShot.current = shot
  const setupCloudWindows = now.slot.number <= 22 || phase === 'wall'
  // While the cloud windows play, paint the following shot on the hidden canvases.
  // Revealing them with the petal wipe still in their buffers flashes pink at the cut.
  const regularShot = inCloudWindows ? afterCloudWindows : shot
  const regularFrame = inCloudWindows ? 0 : now.frame
  const views = [
    { key: 'regular', shot: regularShot, frame: regularFrame, visible: !inCloudWindows },
    ...(setupCloudWindows ? [{
      key: 'cloud-windows', shot: inCloudWindows || now.slot.number === 21 ? cloudWindows : cloudWindowsStill,
      frame: inCloudWindows ? now.frame : 0, visible: inCloudWindows,
    }] : []),
  ]
  // 镜头画面铺满：点了“只看片”
  const full = phase === 'studio' && cinema
  // 鹿鹿 12/2：关了小眼睛的画片，摄影台和左边镜头画面里都不画，播放时也看得到少了它的效果；
  // “只看片”放的是整部短片，一张都不少
  const hidden = useStudio((s) => s.hidden)
  const camShot = useMemo(
    () => (shot && hidden.length && !cinema ? { ...shot, layers: shot.layers.filter((l) => !hidden.includes(l.id)) } : shot),
    [shot, hidden, cinema],
  )
  const c = useCopy()
  const phone = usePhone()
  const cued = useStudio((s) => s.cued)
  const revealing = useStudio((s) => s.revealing)
  // 整屏的拆开演示：摄影台铺满，其余收起来
  const revealFull = phase === 'studio' && revealing === 'full'
  return (
    <div className={`st${full ? ' is-full' : ''}${revealFull ? ' is-reveal' : ''}`}>
      <header className="st-bar">
        <b>{title}</b>
        <span>{tr.t('subtitle')}</span>
        {/* 引导的说明卡是照电脑屏幕排的，手机上不放 */}
        {!phone && <TourButton className="st-guide" />}
        <Credits className="st-credits" />
        <LangSwitch />
      </header>
      <section className="st-monitor st-shot">
        <div className="st-frame">
          {views.map((v) => (
            <div key={v.key} className={v.visible && shot ? 'st-layered' : 'st-layered off'}>
              <StudioCamera shot={v.shot && v.shot === shot && camShot ? camShot : v.shot ?? lastShot.current} frame={v.shot ? v.frame : 0} reportReady={v.visible}>
                {v.key === 'regular' && coverPaintings}
              </StudioCamera>
            </div>
          ))}
          <video
            ref={(el) => {
              filmVideo.el = el
            }}
            className={shot ? 'st-video off' : 'st-video'}
            src={FILM_VIDEO_URL}
            muted
            playsInline
            // 所有位置都拆好了，这段视频实际不会显示；不预读，免得每个访客白下 33 MB（12/3 部署前）
            preload="none"
          />
          {/* 歌词题签：叠在画面最上面（鹿鹿 12/2） */}
          <LyricOverlay />
          {/* 播放到还没读完的一镜：停下来等，告诉观众在读（12/3） */}
          {buffering && <div className="st-buffering" role="status">{tr.t('loading')}…</div>}
        </div>
        <div className="st-cap">{shot ? tr.t('capShot') : tr.t('capHold')}</div>
        {phase === 'studio' && cued && !cinema && !revealFull && (
          <button className="st-cue" onClick={() => useStudio.getState().setPlaying(true)}>
            <span className="st-cue-ring">
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
            </span>
            <span className="st-cue-text">{c.cuePlay}</span>
          </button>
        )}
        {full && <CinemaBar />}
      </section>
      <section className="st-monitor st-stage">
        {views.map((v) => (
          <div key={v.key} className={v.visible ? 'st-stage-view' : 'st-stage-view off'}>
            <Stage shot={v.shot} frame={v.frame} slotKey="hold" spreadOn={spreadOn} active={v.visible}>
              {v.key === 'regular' && coverPaintings}
            </Stage>
          </div>
        ))}
        <div className="st-cap">{shot ? (phone ? c.capStagePhone : tr.t('capStage')) : tr.t('capStageHold')}</div>
        {shot?.spread && (
          <label className="st-spread">
            <input type="checkbox" checked={spreadOn} onChange={(e) => useStudio.setState({ spread: e.target.checked })} />
            {tr.f.spread(shot.spread)}
          </label>
        )}
        {REVEAL_DEMO && shot && !revealing && (
          <button className="st-replay" onClick={replayReveal}>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
              <path d="M4 7h10M4 12h13M4 17h16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            {c.replay}
          </button>
        )}
        {revealFull && shot && (
          <button className="st-reveal-skip" onClick={endReveal}>
            <span className="st-reveal-line">{c.revealLine(shot.layers.length)}</span>
            <span className="st-reveal-sub">{c.revealSub}</span>
            <span className="st-reveal-hint">{c.revealSkip}</span>
          </button>
        )}
      </section>
      {/* 只在手机上显示（studio.css 管） */}
      <p className="st-phone-note">{c.phoneNote}</p>
      <section className="st-tracks">
        <Tracks now={now} />
      </section>
      <Wall />
      <Opening />
      <Tour />
    </div>
  )
}
