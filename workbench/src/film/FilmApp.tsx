// 成片拆解：上面是镜头画面，下面是同一格时画片和摄影机在空间里的样子。
import { useEffect } from 'react'
import { useFilm } from './store'
import { filmShotById, filmShots } from './shots'
import { BreakdownView, ShotView } from './views'
import { FILM_FPS, type FilmLayer } from './types'

/** 播放时的时钟：按真实时间走，每秒 24 格，播完从头再来 */
function useFilmClock() {
  const playing = useFilm((s) => s.playing)
  useEffect(() => {
    if (!playing) return
    const step = 1000 / FILM_FPS
    let last = performance.now()
    let acc = 0
    let raf = 0
    const loop = (now: number) => {
      acc += now - last
      last = now
      if (acc > step * 4) acc = step
      while (acc >= step) {
        const { frame, shotId, setFrame } = useFilm.getState()
        const n = filmShotById(shotId).frames
        setFrame((frame + 1) % n)
        acc -= step
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing])
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`

const kindName: Record<FilmLayer['kind'], string> = {
  plate: '画片',
  sequence: '逐帧换图',
  cloud: '流动的云',
  color: '衬底',
  shade: '灯光遮片',
  light: '光（加色）',
  shape: '矢量纸片',
}

export function FilmApp() {
  useFilmClock()
  const shotId = useFilm((s) => s.shotId)
  const frame = useFilm((s) => s.frame)
  const playing = useFilm((s) => s.playing)
  const spreadOn = useFilm((s) => s.spread)
  const { selectShot, setFrame, setPlaying, setSpread } = useFilm.getState()
  const shot = filmShotById(shotId)
  const cam = shot.camera(frame)
  const spread = shot.spread && spreadOn ? { factor: shot.spread, ref: shot.spreadRef ?? shot.camera(shot.frames - 1) } : undefined
  return (
    <div className="film">
      <div className="film-stage">
        <div className="film-shot">
          <ShotView shot={shot} frame={frame} />
          <div className="cv-overlay">
            <div className="cv-tag">
              第 {shot.number} 镜 · {shot.name}
            </div>
            <div className="cv-frame">
              格 {String(frame + 1).padStart(3, '0')} / {shot.frames}
            </div>
          </div>
        </div>
        <div className="film-breakdown">
          <BreakdownView shot={shot} frame={frame} spread={spread} />
          <div className="cv-overlay">
            <div className="cv-tag">拆解视图 · 拖动旋转，滚轮缩放</div>
            {spread && <div className="cv-frame">层距放大 {shot.spread} 倍示意</div>}
          </div>
        </div>
      </div>
      <aside className="film-side">
        <section>
          <h2>镜头</h2>
          <ul className="film-list">
            {filmShots.map((s) => (
              <li key={s.id}>
                <button className={s.id === shotId ? 'film-pick on' : 'film-pick'} onClick={() => selectShot(s.id)}>
                  <b>
                    {s.number} · {s.name}
                  </b>
                  <span>
                    样片 {fmt(s.ref.start)}–{fmt(s.ref.end)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="scene-note">{shot.note}</p>
          {shot.id === 's20-flight' && <a className="ft-btn" href="./studio.html?shot=16">从卷云合拢开始，连着音乐看</a>}
        </section>
        <section className="film-transport">
          <div className="ft-row">
            <button className="ft-btn" onClick={() => setPlaying(!playing)}>
              {playing ? '暂停' : '播放'}
            </button>
            <button className="ft-btn" disabled={playing} onClick={() => setFrame(Math.max(0, frame - 1))}>
              上一格
            </button>
            <button className="ft-btn" disabled={playing} onClick={() => setFrame(Math.min(shot.frames - 1, frame + 1))}>
              下一格
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={shot.frames - 1}
            value={frame}
            onChange={(e) => {
              setPlaying(false)
              setFrame(Number(e.target.value))
            }}
          />
          <div className="ft-read">
            {(frame / FILM_FPS).toFixed(2)} 秒 · 摄影机 x {cam.x.toFixed(1)}，y {cam.y.toFixed(1)}，离墙 {cam.z.toFixed(1)} cm
          </div>
          {shot.spread && (
            <label className="fp-switch">
              <input type="checkbox" checked={spreadOn} onChange={(e) => setSpread(e.target.checked)} />
              拆解视图放大层距
            </label>
          )}
        </section>
        <section>
          <h2>画片（从远到近）</h2>
          <table className="film-layers">
            <tbody>
              {shot.layers.map((l) => (
                <tr key={l.id}>
                  <td>{l.name}</td>
                  <td>{l.kindLabel ?? kindName[l.kind]}</td>
                  <td>{l.motionLabel ? `z ${+l.z.toFixed(1)} · ${l.motionLabel}` : l.motion ? '跟着摄影机' : `z ${+l.z.toFixed(1)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </aside>
    </div>
  )
}

/** ?render=镜头 只显示镜头画面，供逐格导出。window.__film.setFrame(n) 换格，返回的 Promise 在画好后兑现 */
export function FilmRender({ shotId }: { shotId: string }) {
  const frame = useFilm((s) => s.frame)
  const shot = filmShotById(shotId)
  useEffect(() => {
    ;(window as unknown as { __film: unknown }).__film = {
      frames: shot.frames,
      setFrame: (n: number) =>
        new Promise<void>((resolve) => {
          useFilm.setState({ frame: n })
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        }),
    }
  }, [shot])
  return (
    <div className="film-render">
      <ShotView shot={shot} frame={frame} dpr={1} />
    </div>
  )
}
