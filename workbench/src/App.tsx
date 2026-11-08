import { useClock } from './clock'
import { CameraPicker } from './components/CameraPicker'
import { CameraView } from './components/CameraView'
import { FilmPanel } from './components/FilmPanel'
import { PlanView } from './components/PlanView'
import { Timeline } from './components/Timeline'

export function App() {
  useClock()
  return (
    <div className="app">
      <header className="app-head">
        <span className="kicker">导演小教室 · 画壁</span>
        <h1>入画 · 画中 · 出画</h1>
        <span className="app-hint">选场景 → 选机位 → 录制 → 在时间线里排好 → 播放全片。每秒 12 帧。</span>
      </header>
      <main className="app-main">
        <div className="stage">
          <CameraView />
          <div className="stage-row">
            <PlanView />
            <FilmPanel />
          </div>
        </div>
        <aside className="side">
          <CameraPicker />
          <Timeline />
        </aside>
      </main>
    </div>
  )
}
