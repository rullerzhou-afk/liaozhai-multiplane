import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LangSwitch, useT } from './i18n-ui'
import { Credits } from './Credits'
import { useCopy } from './copy'
import { CHAPTERS, LAYERED_COUNT, SLOTS, type ChapterId, type Slot } from './slots'
import { clipUrl, enterShot, setMuted, themeSong, thumbUrl, useStudio, watchFilm } from './store'

/** 画壁的两种排法：长卷（横着一条，沿着墙往前走）和网格（原来的排法）。两种可以来回切 */
type WallMode = 'scroll' | 'grid'
const savedMode = (() => {
  try {
    return localStorage.getItem('wall-mode')
  } catch {
    return null
  }
})()

const shotLabel = (number: number) => number === 7 ? '07–08' : String(number).padStart(2, '0')

function ClipPlayer({ slot, onDismiss }: { slot: Slot; onDismiss: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const muted = useStudio((s) => s.muted)
  const [failed, setFailed] = useState(false)
  const tr = useT()
  useLayoutEffect(() => {
    const dialog = dialogRef.current!
    const video = videoRef.current!
    const resumeTheme = !themeSong.paused
    themeSong.pause()
    dialog.showModal()
    video.play().catch(() => {})
    return () => {
      video.pause()
      dialog.close()
      if (resumeTheme && useStudio.getState().phase === 'wall') themeSong.play().catch(() => {})
    }
  }, [])
  return (
    <dialog ref={dialogRef} className="wall-player" aria-labelledby="wall-player-title"
      onCancel={(e) => { e.preventDefault(); onDismiss() }}
      onClick={(e) => { if (e.target === e.currentTarget) onDismiss() }}>
      <div className="wall-player-inner">
        <header>
          <h2 id="wall-player-title"><b>{shotLabel(slot.number)}</b>{tr.lang === 'zh' ? slot.zh : slot.en}</h2>
          <button autoFocus aria-label={tr.t('closeClip')} onClick={onDismiss}>×</button>
        </header>
        <video ref={videoRef} src={clipUrl(slot.number)} poster={thumbUrl(slot.number)} muted={muted}
          controls playsInline preload="metadata" onError={() => setFailed(true)} />
        {failed && <p role="alert">{tr.t('clipError')}</p>}
      </div>
    </dialog>
  )
}

export function Wall() {
  const phase = useStudio((s) => s.phase)
  const [preview, setPreview] = useState<Slot | null>(null)
  const tr = useT()
  const c = useCopy()
  const [mode, setMode] = useState<WallMode>(savedMode === 'grid' ? 'grid' : 'scroll')
  const bodyRef = useRef<HTMLDivElement>(null)
  const scroll = mode === 'scroll'
  const mounted = phase === 'wall' || phase === 'studio'

  // ───── 换排法：先量每一格在哪，换完再让它们从旧位置移过去 ─────
  const flip = useRef<{ rects: Map<string, DOMRect>; anchor: string | null } | null>(null)
  const measure = () => {
    const m = new Map<string, DOMRect>()
    bodyRef.current?.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => m.set(el.dataset.flip!, el.getBoundingClientRect()))
    return m
  }
  /** 现在看得到的第一格：换排法后把它摆回眼前，看的还是墙上同一段 */
  const firstVisible = () => {
    const body = bodyRef.current
    if (!body) return null
    const b = body.getBoundingClientRect()
    for (const el of body.querySelectorAll<HTMLElement>('.wall-card[data-flip]')) {
      const r = el.getBoundingClientRect()
      if (r.right > b.left + 24 && r.bottom > b.top + 24 && r.left < b.right && r.top < b.bottom) return el.dataset.flip!
    }
    return null
  }
  const switchMode = (next: WallMode) => {
    if (next === mode) return
    flip.current = { rects: measure(), anchor: firstVisible() }
    setMode(next)
    try {
      localStorage.setItem('wall-mode', next)
    } catch {
      /* 存不了就算了 */
    }
  }
  useLayoutEffect(() => {
    const f = flip.current
    flip.current = null
    const body = bodyRef.current
    if (!f || !body) return
    body.scrollLeft = 0
    body.scrollTop = 0
    const anchor = f.anchor && body.querySelector<HTMLElement>(`[data-flip="${f.anchor}"]`)
    if (anchor) {
      const r = anchor.getBoundingClientRect()
      const b = body.getBoundingClientRect()
      if (mode === 'scroll') body.scrollLeft += r.left - b.left - b.width * 0.06
      else body.scrollTop += r.top - b.top - 56
    }
    updateNav()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const vb = body.getBoundingClientRect()
    const seen = (r: DOMRect) => r.right > vb.left && r.left < vb.right && r.bottom > vb.top && r.top < vb.bottom
    body.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const a = f.rects.get(el.dataset.flip!)
      const z = el.getBoundingClientRect()
      if (!a || (!seen(a) && !seen(z))) return
      const s = a.width / z.width
      el.animate(
        [{ transform: `translate(${a.left - z.left}px, ${a.top - z.top}px) scale(${s})` }, { transform: 'none' }],
        { duration: 720, easing: 'cubic-bezier(0.6, 0, 0.2, 1)' },
      )
    })
    // 段落标题横竖不一样，不挪，淡进来
    body.querySelectorAll<HTMLElement>('.wall-chapter h2, .wall-credits').forEach((el) =>
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 380, fill: 'backwards' }),
    )
  }, [mode])

  // ───── 下面的段落导航：现在在哪一段、看到了墙的哪一截 ─────
  const [nav, setNav] = useState<{ current: ChapterId; from: number; to: number }>({ current: CHAPTERS[0].id, from: 0, to: 0.2 })
  const updateNav = () => {
    const body = bodyRef.current
    if (!body) return
    const horizontal = body.dataset.mode === 'scroll'
    const pos = horizontal ? body.scrollLeft : body.scrollTop
    const size = horizontal ? body.scrollWidth : body.scrollHeight
    const view = horizontal ? body.clientWidth : body.clientHeight
    const b = body.getBoundingClientRect()
    const probe = horizontal ? b.left + b.width * 0.4 : b.top + b.height * 0.3
    let current = CHAPTERS[0].id
    body.querySelectorAll<HTMLElement>('[data-chapter]').forEach((sec) => {
      const r = sec.getBoundingClientRect()
      if ((horizontal ? r.left : r.top) <= probe) current = sec.dataset.chapter as ChapterId
    })
    setNav({ current, from: size ? pos / size : 0, to: size ? Math.min(1, (pos + view) / size) : 1 })
  }
  const jump = (id: ChapterId) => {
    const body = bodyRef.current
    const sec = body?.querySelector<HTMLElement>(`[data-chapter="${id}"]`)
    if (!body || !sec) return
    const r = sec.getBoundingClientRect()
    const b = body.getBoundingClientRect()
    if (scroll) body.scrollTo({ left: body.scrollLeft + r.left - b.left - b.width * 0.03, behavior: 'smooth' })
    else body.scrollTo({ top: body.scrollTop + r.top - b.top - 8, behavior: 'smooth' })
  }
  useEffect(() => {
    if (!mounted) return
    updateNav()
    window.addEventListener('resize', updateNav)
    return () => window.removeEventListener('resize', updateNav)
  }, [mounted])

  // ───── 长卷：滚轮往下就是往右走；按住拖也能走（拖过就不算点击） ─────
  useEffect(() => {
    const body = bodyRef.current
    if (!body || !scroll) return
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      e.preventDefault()
      body.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 32 : 1)
    }
    let start: { x: number; left: number } | null = null
    let moved = false
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || e.pointerType !== 'mouse') return
      start = { x: e.clientX, left: body.scrollLeft }
      moved = false
    }
    const move = (e: PointerEvent) => {
      if (!start) return
      const dx = e.clientX - start.x
      if (!moved && Math.abs(dx) > 6) {
        moved = true
        body.classList.add('dragging')
      }
      if (moved) body.scrollLeft = start.left - dx
    }
    const up = () => {
      start = null
      body.classList.remove('dragging')
      window.setTimeout(() => (moved = false), 0)
    }
    const swallowClick = (e: MouseEvent) => {
      if (!moved) return
      e.preventDefault()
      e.stopPropagation()
    }
    body.addEventListener('wheel', onWheel, { passive: false })
    body.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    body.addEventListener('click', swallowClick, true)
    return () => {
      body.removeEventListener('wheel', onWheel)
      body.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      body.removeEventListener('click', swallowClick, true)
    }
  }, [scroll, mounted])

  // 进了工作台后淡出、留在底下不拆，回来时不用重新排
  if (!mounted) return null
  return (
    <div className={`wall mode-${mode}${phase === 'wall' ? '' : ' out'}`}>
      <header className="wall-head">
        {/* 鹿鹿 12/2：英文版左上角只放英文标题，放大；中文版不变 */}
        {tr.lang === 'zh' ? (
          <div className="wall-title">
            <h1>画壁</h1>
            <p>The Painted Wall</p>
          </div>
        ) : (
          <div className="wall-title en">
            <h1>The Painted Wall</h1>
          </div>
        )}
        {/* 49 镜都接入了，“金边表示已接入”那半句就没用了，只留一句，一行放得下 */}
        <p className="wall-lead">{LAYERED_COUNT === SLOTS.length ? c.wallLead : tr.f.wallLead(LAYERED_COUNT, SLOTS.length)}</p>
        <div className="wall-actions">
          <div className="wall-modes" role="group" aria-label={c.layout}>
            <button className={scroll ? 'on' : ''} aria-pressed={scroll} onClick={() => switchMode('scroll')}>
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
                <path d="M2 7h20M2 17h20M5 7v10M11 7v10M17 7v10" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
              {c.modeScroll}
            </button>
            <button className={scroll ? '' : 'on'} aria-pressed={!scroll} onClick={() => switchMode('grid')}>
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
                <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
              {c.modeGrid}
            </button>
          </div>
          <button className="wall-watch" onClick={watchFilm}>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
              <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
            </svg>
            {tr.t('watchFilm')}
          </button>
          <MusicButton />
          <LangSwitch />
        </div>
      </header>
      <div className="wall-body" id="wall-body" ref={bodyRef} data-mode={mode} onScroll={updateNav}>
        {CHAPTERS.map((ch, ci) => (
          <section key={ch.id} className="wall-chapter" data-chapter={ch.id}>
            <h2>
              <i>{String(ci + 1).padStart(2, '0')}</i>
              <span>{tr.lang === 'zh' ? ch.zh : ch.en}</span>
            </h2>
            <div className="wall-grid">
              {SLOTS.filter((s) => s.chapter === ch.id).map((s) => (
                <div key={s.number} className="wall-card" data-flip={s.number}>
                  <button className={s.shot ? 'wall-cell layered' : 'wall-cell'} onClick={() => enterShot(s.number)}>
                    <LiveThumb slot={s}>
                      {s.shot && <em>{tr.f.layersBadge(s.shot.layers.length)}</em>}
                    </LiveThumb>
                    <span className="wall-name">
                      <b>{shotLabel(s.number)}</b>
                      {tr.lang === 'zh' ? s.zh : s.en}
                    </span>
                  </button>
                  <button className="wall-play-clip" aria-haspopup="dialog"
                    aria-label={`${tr.t('playClip')} · ${shotLabel(s.number)} ${tr.lang === 'zh' ? s.zh : s.en}`}
                    onClick={(e) => { e.currentTarget.focus({ preventScroll: true }); setPreview(s) }}>
                    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden><path fill="currentColor" d="M4 2v12l10-6z" /></svg>
                    {tr.t('playClip')}
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
        <Credits line className="wall-credits" />
      </div>
      <nav className="wall-nav" aria-label={c.chapters}>
        {CHAPTERS.map((ch, ci) => (
          <button key={ch.id} className={nav.current === ch.id ? 'on' : ''} onClick={() => jump(ch.id)}>
            <i>{String(ci + 1).padStart(2, '0')}</i>
            {tr.lang === 'zh' ? ch.zh : ch.en}
          </button>
        ))}
        <WallScrubber body={bodyRef} from={nav.from} to={nav.to} horizontal={scroll} label={c.position} />
        {scroll && <span className="wall-hint">{c.scrollHint}</span>}
      </nav>
      {phase === 'wall' && preview && <ClipPlayer slot={preview} onDismiss={() => setPreview(null)} />}
    </div>
  )
}

/** 缩略图：鼠标停一会儿，这一格就在原位动起来（放这一镜的片段，静音、循环） */
function LiveThumb({ slot, children }: { slot: Slot; children?: React.ReactNode }) {
  const [live, setLive] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <span
      className="wall-img"
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setLive(true), 260)
      }}
      onPointerLeave={() => {
        window.clearTimeout(timer.current)
        setLive(false)
      }}
    >
      <img src={thumbUrl(slot.number)} alt="" loading="lazy" draggable={false} />
      {live && <video className="wall-live" src={clipUrl(slot.number)} muted autoPlay loop playsInline />}
      {children}
    </span>
  )
}

/** 画壁上的背景音乐开关（鹿鹿 12/2：整页没有能停音乐的地方）。和工作台里的“音乐 开/关”是同一个状态 */
function MusicButton() {
  const tr = useT()
  const muted = useStudio((s) => s.muted)
  return (
    <button className={muted ? 'wall-music off' : 'wall-music'} aria-pressed={!muted} onClick={() => setMuted(!muted)}>
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
        {muted ? (
          <path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        ) : (
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.6a7.6 7.6 0 0 1 0 10.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        )}
      </svg>
      {muted ? tr.t('musicOff') : tr.t('musicOn')}
    </button>
  )
}

/**
 * 底下那条金色的进度条：亮的一截是现在看到的那段墙。
 * 鹿鹿 12/2：看着像能拖的条，就做成能拖的。按住亮的那截拖，或者点条上别处直接跳过去；
 * 长卷时拖的是横着走，网格时是上下翻。键盘左右键也能走。
 */
function WallScrubber({ body, from, to, horizontal, label }: {
  body: React.RefObject<HTMLDivElement | null>
  from: number
  to: number
  horizontal: boolean
  label: string
}) {
  const track = useRef<HTMLDivElement>(null)
  const grab = useRef(0)
  const [dragging, setDragging] = useState(false)
  const span = Math.max(0.02, to - from)
  const moveTo = (clientX: number) => {
    const el = body.current
    const t = track.current
    if (!el || !t) return
    const r = t.getBoundingClientRect()
    const u = (clientX - r.left) / r.width - grab.current
    const size = horizontal ? el.scrollWidth : el.scrollHeight
    const view = horizontal ? el.clientWidth : el.clientHeight
    const pos = Math.max(0, Math.min(size - view, u * size))
    if (horizontal) el.scrollLeft = pos
    else el.scrollTop = pos
  }
  const step = (dir: number, page = 0.8) => {
    const el = body.current
    if (!el) return
    if (horizontal) el.scrollBy({ left: dir * el.clientWidth * page, behavior: 'smooth' })
    else el.scrollBy({ top: dir * el.clientHeight * page, behavior: 'smooth' })
  }
  const pct = span >= 1 ? 0 : Math.round((from / (1 - span)) * 100)
  return (
    <div
      ref={track}
      className={dragging ? 'wall-progress dragging' : 'wall-progress'}
      role="slider"
      tabIndex={0}
      aria-label={label}
      title={label}
      aria-controls="wall-body"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, Math.max(0, pct))}
      aria-valuetext={`${Math.min(100, Math.max(0, pct))}%`}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        const r = e.currentTarget.getBoundingClientRect()
        const u = (e.clientX - r.left) / r.width
        // 按在亮的那截上：按住哪儿就拖哪儿；按在别处：让亮的那截居中跳过去
        grab.current = u >= from && u <= from + span ? u - from : span / 2
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
        moveTo(e.clientX)
      }}
      onPointerMove={(e) => {
        if (dragging) moveTo(e.clientX)
      }}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      onKeyDown={(e) => {
        const k = e.key
        if (k === 'ArrowRight' || k === 'ArrowDown') step(1, 0.4)
        else if (k === 'ArrowLeft' || k === 'ArrowUp') step(-1, 0.4)
        else if (k === 'PageDown') step(1)
        else if (k === 'PageUp') step(-1)
        else if (k === 'Home') step(-1, 1e4)
        else if (k === 'End') step(1, 1e4)
        else return
        e.preventDefault()
      }}
    >
      <i style={{ left: `${from * 100}%`, width: `${span * 100}%` }} />
    </div>
  )
}
