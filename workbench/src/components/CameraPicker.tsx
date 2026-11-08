import { sceneById, scenes } from '../scene'
import { activeCameraId, activeSceneId, useStudio } from '../store'

export function CameraPicker() {
  // 播放时高亮正在播的片段所用的场景和机位
  const sceneId = useStudio(activeSceneId)
  const selected = useStudio(activeCameraId)
  const mode = useStudio((s) => s.mode)
  const selectScene = useStudio((s) => s.selectScene)
  const selectCamera = useStudio((s) => s.selectCamera)
  const startRecording = useStudio((s) => s.startRecording)
  const locked = mode !== 'preview'
  const scene = sceneById(sceneId)

  return (
    <section className="picker">
      <h2>选场景</h2>
      <div className="scene-tabs" role="tablist">
        {scenes.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={s.id === sceneId}
            className={s.id === sceneId ? 'scene-tab on' : 'scene-tab'}
            disabled={locked}
            onClick={() => selectScene(s.id)}
          >
            {s.name}
            {s.placeholder && <span className="ph-dot" title="占位">占位</span>}
          </button>
        ))}
      </div>
      <p className="scene-note">{scene.note}</p>
      {scene.placeholder && <p className="scene-ph">占位：{scene.placeholder}</p>}

      <h2>选机位</h2>
      <ul>
        {scene.cameras.map((p) => (
          <li key={p.id}>
            <button
              className={p.id === selected ? 'cam-card on' : 'cam-card'}
              disabled={locked}
              onClick={() => selectCamera(p.id)}
            >
              <span className="cam-no">{p.id}</span>
              <span className="cam-body">
                <span className="cam-name">
                  {p.name} <em>{p.move}</em>
                </span>
                <span className="cam-note">{p.note}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button className="rec-btn" disabled={locked} onClick={startRecording}>
        {mode === 'recording' ? '● 录制中…' : '● 录制这一段（3 秒）'}
      </button>
    </section>
  )
}
