import { shotOf } from '../scene'
import { FPS } from '../shots/geometry'
import { SHOT_FRAMES } from '../shots/constants'
import { useStudio } from '../store'

const seconds = (frames: number) => `${(frames / FPS).toFixed(frames % FPS === 0 ? 0 : 1)} 秒`

export function Timeline() {
  const takes = useStudio((s) => s.takes)
  const mode = useStudio((s) => s.mode)
  const playIndex = useStudio((s) => s.playIndex)
  const playAll = useStudio((s) => s.playAll)
  const stop = useStudio((s) => s.stop)
  const moveTake = useStudio((s) => s.moveTake)
  const removeTake = useStudio((s) => s.removeTake)
  const editable = mode === 'preview'

  return (
    <section className="timeline">
      <div className="tl-head">
        <h2>时间线</h2>
        <span className="tl-total">
          {takes.length} 段 · 共 {seconds(takes.length * SHOT_FRAMES)}
        </span>
        {mode === 'playback' ? (
          <button className="tl-play" onClick={stop}>
            ■ 停止
          </button>
        ) : (
          <button className="tl-play" disabled={takes.length === 0 || mode === 'recording'} onClick={playAll}>
            ▶ 播放全片
          </button>
        )}
      </div>
      {takes.length === 0 ? (
        <p className="tl-empty">还没有片段。选一个机位，点“录制”，录好的片段会排在这里。</p>
      ) : (
        <ol className="tl-list">
          {takes.map((t, i) => {
            const { scene, preset } = shotOf(t.sceneId, t.cameraId)
            const playing = mode === 'playback' && i === playIndex
            return (
              <li key={t.key} className={playing ? 'tl-take on' : 'tl-take'}>
                <span className="tl-idx">{i + 1}</span>
                <span className="tl-name">
                  机位 {preset.id} · {preset.name}
                  <span className="tl-dur">
                    {scene.name} · {seconds(SHOT_FRAMES)}
                  </span>
                </span>
                <span className="tl-ops">
                  <button disabled={!editable || i === 0} onClick={() => moveTake(i, -1)} aria-label="上移">
                    ↑
                  </button>
                  <button
                    disabled={!editable || i === takes.length - 1}
                    onClick={() => moveTake(i, 1)}
                    aria-label="下移"
                  >
                    ↓
                  </button>
                  <button disabled={!editable} onClick={() => removeTake(i)} aria-label="删除">
                    ×
                  </button>
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
