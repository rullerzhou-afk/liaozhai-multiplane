import { useState } from 'react'
import { useClock } from './clock'
import { CameraPicker } from './components/CameraPicker'
import { CameraView } from './components/CameraView'
import { FilmPanel } from './components/FilmPanel'
import { PlanView } from './components/PlanView'
import { Timeline } from './components/Timeline'
import { FilmApp, FilmRender } from './film/FilmApp'

function Classroom() {
  useClock()
  return (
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
  )
}

type Tab = 'film' | 'classroom'

export function App() {
  const params = new URLSearchParams(location.search)
  const render = params.get('render')
  const [tab, setTab] = useState<Tab>(params.has('still') || params.get('tab') === 'classroom' ? 'classroom' : 'film')
  if (render) return <FilmRender shotId={render} />
  return (
    <div className="app">
      <header className="app-head">
        <span className="kicker">画壁 · 多层摄影台</span>
        <nav className="app-tabs">
          <a className="app-tab" href="./studio.html">分镜墙</a>
          <button className={tab === 'film' ? 'app-tab on' : 'app-tab'} onClick={() => setTab('film')}>
            成片拆解
          </button>
          <button className={tab === 'classroom' ? 'app-tab on' : 'app-tab'} onClick={() => setTab('classroom')}>
            导演小教室
          </button>
        </nav>
        <span className="app-hint">
          {tab === 'film'
            ? '上面是摄影机拍到的画面，下面是同一格时画片和摄影机在空间里的位置。'
            : '选场景 → 选机位 → 录制 → 在时间线里排好 → 播放全片。每秒 12 帧。'}
        </span>
      </header>
      {tab === 'film' ? <FilmApp /> : <Classroom />}
    </div>
  )
}
