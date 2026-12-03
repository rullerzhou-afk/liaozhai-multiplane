// 下半屏：播放控制、整片条（全片每一镜）、当前这一镜的图层轨道、选中图层的参数。
import { useRef } from 'react'
import { layerPlacement } from '../film/layers'
import { FILM_FPS, type FilmLayer } from '../film/types'
import { useT, type UIKey } from './i18n'
import { FILM_SECONDS, LAYERED_COUNT, SLOTS, type Slot } from './slots'
import { backToWall, setMuted, toggleHidden, useNow, useStudio } from './store'
import { useCopy } from './copy'
import { LYRIC_EN, LYRIC_ZH, isLyricLayer, lyricAt, lyricsBetween } from './lyrics'

/** 歌词题签那两行的颜色：纸签的颜色 */
const LYRIC_COLOR = '#efe5cd'

// 镜头格式还在加新的图层种类，这里没列到的先按“画片”的颜色显示，不让页面坏掉
const COLORS: Record<string, string> = {
  plate: '#c9a24a',
  shape: '#c9a24a',
  sequence: '#d8573f',
  cloud: '#5b9bd8',
  color: '#8a8273',
  shade: '#8f7fc8',
  light: '#f0c36a',
}
const colorOf = (kind: string) => COLORS[kind] ?? '#c9a24a'
const KNOWN = new Set(Object.keys(COLORS))
type T = ReturnType<typeof useT>
const kindName = (kind: string, tr: T) => (KNOWN.has(kind) ? tr.t(`k_${kind}` as UIKey) : kind)
const slotName = (s: Slot, tr: T) => (tr.lang === 'zh' ? s.zh : s.en)

const timecode = (sec: number) => {
  const total = Math.round(sec * FILM_FPS)
  const f = total % FILM_FPS
  const s = Math.floor(total / FILM_FPS)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}:${String(f).padStart(2, '0')}`
}

function motionText(l: FilmLayer, tr: T) {
  if (l.motionLabel) return tr.d(l.motionLabel)
  if (l.kind === 'sequence') return tr.f.seq(l.fps, l.frames.length)
  if (l.kind === 'cloud') return tr.f.cloudFlow(l.period)
  if (l.kind === 'shade') return tr.t('lightFollows')
  if (l.kind === 'light') return tr.t('flicker')
  return l.motion ? tr.t('followsCamera') : tr.t('still')
}

type Now = ReturnType<typeof useNow>

function Transport({ now }: { now: Now }) {
  const tr = useT()
  const c = useCopy()
  const playing = useStudio((s) => s.playing)
  const muted = useStudio((s) => s.muted)
  const loop = useStudio((s) => s.loop)
  const { setPlaying, setTime } = useStudio.getState()
  const { slot, frame, frames, time } = now
  return (
    <div className="tk-transport">
      <button className="tk-btn tk-play" onClick={() => setPlaying(!playing)} aria-label={playing ? tr.t('pause') : tr.t('play')}>
        {playing ? (
          <svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
        )}
      </button>
      <button className="tk-btn tk-step" disabled={playing} onClick={() => setTime(time - 1 / FILM_FPS)}>{tr.t('prevFrame')}</button>
      <button className="tk-btn tk-step" disabled={playing} onClick={() => setTime(time + 1 / FILM_FPS)}>{tr.t('nextFrame')}</button>
      <span className="tk-time">{timecode(time)}</span>
      <span className="tk-shot">
        {tr.f.shotNo(slot.number)} · {slotName(slot, tr)}
        <em>{tr.f.frameOf(frame + 1, frames)}</em>
      </span>
      <span className="tk-gap" />
      <button
        className={loop ? 'tk-btn tk-toggle on' : 'tk-btn tk-toggle'}
        aria-pressed={loop}
        onClick={() => useStudio.setState({ loop: !loop })}
      >
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden>
          <path d="M4 11V9a3 3 0 0 1 3-3h11l-3-3M20 13v2a3 3 0 0 1-3 3H6l3 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {c.loopShot}
      </button>
      <button className="tk-btn" onClick={backToWall}>{tr.t('backToWall')}</button>
      <button className="tk-btn" onClick={() => setMuted(!muted)}>{muted ? tr.t('musicOff') : tr.t('musicOn')}</button>
      <button className="tk-btn" onClick={() => useStudio.setState({ cinema: true })}>{tr.t('watch')}</button>
    </div>
  )
}

/** 在一条横轨上按下、拖动，换算成 0–1 的位置 */
function useScrub(onScrub: (u: number) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const at = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect()
    useStudio.setState({ playing: false })
    onScrub(Math.min(1, Math.max(0, (clientX - r.left) / r.width)))
  }
  return {
    ref,
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      at(e.clientX)
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.buttons & 1) at(e.clientX)
    },
  }
}

/** 整片条：全片每一镜按真实时间排开；拆好的是金色，还没拆的是灰色（放视频占位） */
function FilmStrip({ now }: { now: Now }) {
  const tr = useT()
  const scrub = useScrub((u) => useStudio.getState().setTime(u * FILM_SECONDS))
  return (
    <div className="tk-row">
      <div className="tk-label tk-label-head">
        <b>{tr.t('film')}</b>
        <span>{tr.f.splitCount(LAYERED_COUNT, SLOTS.length)}</span>
      </div>
      <div className="tk-film" {...scrub}>
        {SLOTS.map((s) => (
          <div
            key={s.number}
            className={`tk-clip${s.shot ? ' layered' : ''}${s.number === now.slot.number ? ' on' : ''}`}
            style={{ left: `${(s.start / FILM_SECONDS) * 100}%`, width: `${((s.end - s.start) / FILM_SECONDS) * 100}%` }}
            title={`${tr.f.shotNo(s.number)} · ${slotName(s, tr)}`}
          >
            <span>{s.number}</span>
          </div>
        ))}
        <i className="tk-head" style={{ left: `${(now.time / FILM_SECONDS) * 100}%` }} />
      </div>
    </div>
  )
}

/** 小眼睛：睁着是在摄影台上画，闭着是不画 */
function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      {open ? <circle cx="12" cy="12" r="2.8" fill="currentColor" /> : <path d="M4 20L20 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />}
    </svg>
  )
}

function LayerRows({ now }: { now: Now }) {
  const tr = useT()
  const c = useCopy()
  const selected = useStudio((s) => s.selectedLayer)
  const hidden = useStudio((s) => s.hidden)
  const { slot, frame, frames } = now
  const seconds = frames / FILM_FPS
  const scrub = useScrub((u) => useStudio.getState().setTime((slot.shot?.ref.start ?? slot.start) + Math.round(u * (frames - 1)) / FILM_FPS))
  const shot = slot.shot
  // 轨道从近到远排：最上面一条是离摄影机最近的画片
  const rows = shot ? [...shot.layers].reverse() : []
  // 歌词题签比所有画片都近，排在最上面；英文界面多一行英文（鹿鹿 12/2）
  const lyricRows = shot
    ? tr.lang === 'en'
      ? [{ id: LYRIC_ZH, name: c.lyricZh }, { id: LYRIC_EN, name: c.lyricEn }]
      : [{ id: LYRIC_ZH, name: c.lyricZh }]
    : []
  const from = shot?.ref.start ?? slot.start
  const sung = lyricsBetween(from, from + seconds)
  return (
    <div className="tk-layers">
      <div className="tk-labels">
        <div className="tk-label tk-label-head">
          {hidden.length > 0 ? (
            <button className="tk-eye" onClick={() => useStudio.setState({ hidden: [] })} title={c.showAll} aria-label={c.showAll}>
              <EyeIcon open />
            </button>
          ) : (
            <span className="tk-eye-gap" />
          )}
          <b>{tr.t('layersHead')}</b>
          <span>{shot ? tr.t('nearToFar') : ''}</span>
        </div>
        {lyricRows.map((r) => {
          const off = hidden.includes(r.id)
          return (
            <div key={r.id} className={`tk-label tk-layer tk-lyric${selected === r.id ? ' on' : ''}${off ? ' off' : ''}`}>
              <button
                className="tk-eye"
                aria-pressed={!off}
                aria-label={off ? c.showPlate(r.name) : c.hidePlate(r.name)}
                title={off ? c.showPlate(r.name) : c.hidePlate(r.name)}
                onClick={() => toggleHidden(r.id)}
              >
                <EyeIcon open={!off} />
              </button>
              <button
                className="tk-pick"
                onClick={() => useStudio.getState().selectLayer(selected === r.id ? null : r.id)}
                title={`${r.name} · ${c.lyricKind}`}
              >
                <i style={{ background: LYRIC_COLOR }} />
                <b>{r.name}</b>
                <span>{c.lyricKind}</span>
              </button>
            </div>
          )
        })}
        {rows.map((l) => {
          const off = hidden.includes(l.id)
          const name = tr.d(l.name)
          return (
            <div key={l.id} className={`tk-label tk-layer${selected === l.id ? ' on' : ''}${off ? ' off' : ''}`}>
              {/* 鹿鹿 12/2：每层一个小眼睛，关了摄影台和镜头画面里都藏起来；“只看片”放的整片不受影响 */}
              <button
                className="tk-eye"
                aria-pressed={!off}
                aria-label={off ? c.showPlate(name) : c.hidePlate(name)}
                title={off ? c.showPlate(name) : c.hidePlate(name)}
                onClick={() => toggleHidden(l.id)}
              >
                <EyeIcon open={!off} />
              </button>
              <button
                className="tk-pick"
                onClick={() => useStudio.getState().selectLayer(selected === l.id ? null : l.id)}
                title={`${name} · ${kindName(l.kind, tr)}`}
              >
                <i style={{ background: colorOf(l.kind) }} />
                <b>{name}</b>
                <span>{kindName(l.kind, tr)}</span>
              </button>
            </div>
          )
        })}
        {!shot && (
          <div className="tk-label tk-layer">
            <i style={{ background: '#7d7466' }} />
            <b>{tr.t('holdLayer')}</b>
            <span>{tr.t('holdKind')}</span>
          </div>
        )}
      </div>
      <div className="tk-lanes" {...scrub}>
        <div className="tk-ruler" style={{ backgroundSize: `${100 / seconds}% 100%` }}>
          {Array.from({ length: Math.floor(seconds) + 1 }, (_, i) => (
            <span key={i} style={{ left: `${(i / seconds) * 100}%` }}>{tr.f.sec(i)}</span>
          ))}
        </div>
        {lyricRows.map((r) => (
          <div key={r.id} className={`tk-lane tk-lyric${selected === r.id ? ' on' : ''}${hidden.includes(r.id) ? ' off' : ''}`} onClick={() => useStudio.getState().selectLayer(r.id)}>
            {sung.map((l) => {
              const a = Math.max(0, (l.t0 - from) / seconds)
              const b = Math.min(1, (l.t1 - from) / seconds)
              return (
                <div key={l.t0} className="tk-bar" style={{ left: `${a * 100}%`, width: `${(b - a) * 100}%`, ['--c' as string]: LYRIC_COLOR }} data-kind="lyric">
                  <span>{r.id === LYRIC_EN ? l.en.join(', ') : l.zh.join('　')}</span>
                </div>
              )
            })}
            {sung.length === 0 && <span className="tk-lyric-none">{c.lyricNone}</span>}
          </div>
        ))}
        {rows.map((l) => {
          let from = 0
          let to = 1
          if (l.kind === 'sequence') {
            from = Math.min(1, l.start / seconds)
            to = Math.min(1, (l.start + l.frames.length / l.fps) / seconds)
          }
          const moving = l.kind === 'sequence' || l.kind === 'cloud' || l.kind === 'shade' || l.kind === 'light' || !!l.motion
          return (
            <div key={l.id} className={`tk-lane${selected === l.id ? ' on' : ''}${hidden.includes(l.id) ? ' off' : ''}`} onClick={() => useStudio.getState().selectLayer(l.id)}>
              <div
                className={moving ? 'tk-bar moving' : 'tk-bar'}
                style={{
                  left: `${from * 100}%`,
                  width: `${(to - from) * 100}%`,
                  ['--c' as string]: colorOf(l.kind),
                  // 逐帧换图的轨道上，每换一张图画一道刻度
                  ...(l.kind === 'sequence' ? { backgroundSize: `${100 / l.frames.length}% 100%` } : {}),
                }}
                data-kind={l.kind}
              >
                <span>{motionText(l, tr)}</span>
              </div>
            </div>
          )
        })}
        {!shot && (
          <div className="tk-lane">
            <div className="tk-bar hold" style={{ left: 0, width: '100%', ['--c' as string]: '#7d7466' }}>
              <span>{tr.t('holdBar')}</span>
            </div>
          </div>
        )}
        <i className="tk-head" style={{ left: `${(frame / Math.max(1, frames - 1)) * 100}%` }} />
      </div>
    </div>
  )
}

/** 选中图层这一格的参数；没选时放这一镜的说明 */
function Inspector({ now }: { now: Now }) {
  const tr = useT()
  const c = useCopy()
  const selected = useStudio((s) => s.selectedLayer)
  const hidden = useStudio((s) => s.hidden)
  const { slot, frame, frames } = now
  const shot = slot.shot
  const title = `${tr.f.shotNo(slot.number)} · ${slotName(slot, tr)}`
  if (!shot) {
    return (
      <aside className="tk-inspect">
        <h3>{title}</h3>
        <p>{tr.t('holdNote')}</p>
        <dl>
          <dt>{tr.t('length')}</dt>
          <dd>{tr.f.lengthOf(frames, (frames / FILM_FPS).toFixed(2))}</dd>
        </dl>
      </aside>
    )
  }
  if (isLyricLayer(selected)) return <LyricInspector id={selected!} time={now.time} />
  const layer = shot.layers.find((l) => l.id === selected)
  const cam = shot.camera(frame)
  if (!layer) {
    return (
      <aside className="tk-inspect">
        <h3>{title}</h3>
        <p>{tr.d(shot.note)}</p>
        <dl>
          <dt>{tr.t('camera')}</dt>
          <dd>{tr.f.camAt(cam.x.toFixed(1), cam.y.toFixed(1), cam.z.toFixed(1))}</dd>
          <dt>{tr.t('plates')}</dt>
          <dd>{tr.f.plateCount(shot.layers.length, shot.frames, (shot.frames / FILM_FPS).toFixed(2))}</dd>
        </dl>
        <p className="tk-hint">{tr.t('hint')}</p>
      </aside>
    )
  }
  const p = layerPlacement(layer, frame)
  const deg = (r: number) => `${((r * 180) / Math.PI).toFixed(1)}°`
  return (
    <aside className="tk-inspect">
      <h3>
        <i style={{ background: colorOf(layer.kind) }} />
        {tr.d(layer.name)}
      </h3>
      <dl>
        <dt>{tr.t('kind')}</dt>
        <dd>{kindName(layer.kind, tr)}</dd>
        <dt>{tr.t('position')}</dt>
        <dd>{tr.f.cm(`x ${p.x.toFixed(1)} · y ${p.y.toFixed(1)} · z ${p.z.toFixed(1)}`)}</dd>
        <dt>{tr.t('toCamera')}</dt>
        <dd>{tr.f.cm((cam.z - p.z).toFixed(1))}</dd>
        <dt>{tr.t('size')}</dt>
        <dd>{tr.f.cm(`${p.w.toFixed(1)} × ${p.h.toFixed(1)}`)}</dd>
        <dt>{tr.t('rotation')}</dt>
        <dd>{tr.f.rot(deg(p.rot), deg(p.yaw))}</dd>
        <dt>{tr.t('opacity')}</dt>
        <dd>{Math.round(p.opacity * 100)}%</dd>
        <dt>{tr.t('motion')}</dt>
        <dd>{motionText(layer, tr)}</dd>
      </dl>
      {hidden.includes(layer.id) && <p className="tk-hint">{c.hiddenNote}</p>}
    </aside>
  )
}

/** 选中歌词那一行：这一格在唱哪句、题签贴在哪个角 */
function LyricInspector({ id, time }: { id: string; time: number }) {
  const c = useCopy()
  const hidden = useStudio((s) => s.hidden)
  const cur = lyricAt(time)
  const en = id === LYRIC_EN
  return (
    <aside className="tk-inspect">
      <h3>
        <i style={{ background: LYRIC_COLOR }} />
        {en ? c.lyricEn : c.lyricZh}
      </h3>
      <dl>
        <dt>{c.lyricNow}</dt>
        <dd className={en ? 'tk-lyric-en' : 'tk-lyric-zh'}>{cur ? (en ? cur.lyric.en.join(', ') : cur.lyric.zh.join('　')) : c.lyricBetween}</dd>
        {cur && (
          <>
            <dt>{c.lyricCorner}</dt>
            <dd>{c.corners[cur.spot]}</dd>
          </>
        )}
      </dl>
      <p>{c.lyricNote}</p>
      {hidden.includes(id) && <p className="tk-hint">{c.hiddenNote}</p>}
    </aside>
  )
}

export function Tracks({ now }: { now: Now }) {
  return (
    <div className="tk">
      <Transport now={now} />
      <div className="tk-body">
        <div className="tk-main">
          <FilmStrip now={now} />
          <LayerRows now={now} />
        </div>
        <Inspector now={now} />
      </div>
    </div>
  )
}
