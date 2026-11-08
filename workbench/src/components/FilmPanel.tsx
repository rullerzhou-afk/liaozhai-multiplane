import { defaultFilm, useStudio, type FilmSettings } from '../store'

type Knob = Exclude<keyof FilmSettings, 'enabled'>

const knobs: { key: Knob; label: string; hint: string }[] = [
  { key: 'grade', label: '调色', hint: '降饱和、偏暖、压对比' },
  { key: 'grain', label: '颗粒', hint: '每帧不同的胶片噪点' },
  { key: 'flicker', label: '闪烁', hint: '每帧亮度轻微起伏' },
  { key: 'weave', label: '片门抖动', hint: '画面每帧轻微错位' },
  { key: 'vignette', label: '暗角', hint: '四角压暗' },
  { key: 'dust', label: '划痕尘点', hint: '偶尔的竖线和小点' },
  { key: 'soften', label: '柔化', hint: '去掉数字画面的锐利感' },
]

export function FilmPanel() {
  const film = useStudio((s) => s.film)
  const setFilm = useStudio((s) => s.setFilm)
  return (
    <section className="film-panel">
      <div className="fp-head">
        <h2>画面质感 · 老电影</h2>
        <label className="fp-switch">
          <input type="checkbox" checked={film.enabled} onChange={(e) => setFilm({ enabled: e.target.checked })} />
          {film.enabled ? '开' : '关'}
        </label>
        <button className="fp-reset" onClick={() => setFilm({ ...defaultFilm, enabled: film.enabled })}>
          恢复默认
        </button>
      </div>
      <div className={film.enabled ? 'fp-grid' : 'fp-grid off'}>
        {knobs.map((k) => (
          <label key={k.key} className="fp-knob" title={k.hint}>
            <span className="fp-label">
              {k.label} <b>{Math.round(film[k.key] * 100)}</b>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={film[k.key]}
              disabled={!film.enabled}
              onChange={(e) => setFilm({ [k.key]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
    </section>
  )
}
