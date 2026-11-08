import { sceneById, shotOf } from '../scene'
import { zhu } from '../scene/actors'
import type { Vec3 } from '../scene/types'
import { halfHorizontalFov } from '../shots/geometry'
import { SHOT_FRAMES } from '../shots/constants'
import { activeCameraId, activeSceneId, useStudio } from '../store'

// 俯视图：横轴是 x，纵轴是 z（往下离画片越远）。单位厘米，与三维场景相同。

function CameraGlyph({ at, active, k }: { at: Vec3; active: boolean; k: number }) {
  return (
    <g transform={`translate(${at.x} ${at.z}) scale(${k})`}>
      {active && <circle r={34} className="pv-ring" />}
      <rect x={-17} y={-8} width={34} height={24} rx={3} className={active ? 'pv-cam on' : 'pv-cam'} />
      <path d="M -9 -8 L 9 -8 L 13 -20 L -13 -20 Z" className={active ? 'pv-cam on' : 'pv-cam'} />
    </g>
  )
}

export function PlanView() {
  const sceneId = useStudio(activeSceneId)
  const activeId = useStudio(activeCameraId)
  const frame = useStudio((s) => s.frame)
  const mode = useStudio((s) => s.mode)
  const selectCamera = useStudio((s) => s.selectCamera)
  const scene = sceneById(sceneId)
  const live = shotOf(sceneId, activeId).preset.evaluate(frame)
  const cam = live.camera

  // 视图范围：包住所有画片和所有机位的起止点
  const back = scene.layers[0]
  const halfW = back.width / 2
  let maxZ = 0
  for (const c of scene.cameras) {
    maxZ = Math.max(maxZ, c.evaluate(0).camera.z, c.evaluate(SHOT_FRAMES - 1).camera.z)
  }
  const margin = halfW * 0.12
  const view = { x: back.x - halfW - margin, z: -margin * 1.2, w: back.width + margin * 2, h: maxZ + margin * 2.4 }
  // 图标和字号随视图大小缩放，不同场景看起来一样大
  const k = view.w / 940

  const reach = (cam.z - back.z) * Math.tan(halfHorizontalFov)
  const step = back.width > 1000 ? 200 : 100
  const grid = []
  for (let x = Math.ceil(view.x / step) * step; x <= view.x + view.w; x += step)
    grid.push(<line key={`x${x}`} x1={x} x2={x} y1={view.z} y2={view.z + view.h} />)
  for (let z = step; z <= view.z + view.h; z += step)
    grid.push(<line key={`z${z}`} x1={view.x} x2={view.x + view.w} y1={z} y2={z} />)

  return (
    <div className="plan-view">
      <div className="pv-title">
        俯视机位示意 <span>单位 cm · 摄影机视线始终垂直于画片</span>
      </div>
      <svg viewBox={`${view.x} ${view.z} ${view.w} ${view.h}`} role="img" aria-label="俯视机位示意图">
        <g className="pv-grid" style={{ strokeWidth: k }}>
          {grid}
        </g>

        {/* 画片 */}
        {scene.layers.map((l, i) => (
          <g key={l.id}>
            <line x1={l.x - l.width / 2} x2={l.x + l.width / 2} y1={l.z} y2={l.z} className="pv-wall" style={{ strokeWidth: 8 * k }} />
            <text x={l.x - l.width / 2} y={l.z - 14 * k - i * 30 * k} className="pv-label" style={{ fontSize: 26 * k }}>
              {l.name}　z = {l.z}
            </text>
          </g>
        ))}

        {/* 当前机位的视野 */}
        <path
          d={`M ${cam.x} ${cam.z} L ${cam.x - reach} ${back.z} L ${cam.x + reach} ${back.z} Z`}
          className="pv-fov"
          style={{ strokeWidth: 1.5 * k }}
        />

        {/* 各机位：起点、路径、编号 */}
        {scene.cameras.map((p) => {
          const a = p.evaluate(0).camera
          const b = p.evaluate(SHOT_FRAMES - 1).camera
          const moves = Math.hypot(b.x - a.x, b.z - a.z) > 1
          const isActive = p.id === activeId
          return (
            <g key={p.id} className={mode === 'preview' ? 'pv-pick' : 'pv-pick locked'} onClick={() => selectCamera(p.id)}>
              {moves && (
                <line x1={a.x} y1={a.z} x2={b.x} y2={b.z} className="pv-path" style={{ strokeWidth: 2 * k }} markerEnd="url(#pv-arrow)" />
              )}
              {/* 选中机位的图标随帧移动，其余停在起点 */}
              {!isActive && <CameraGlyph at={a} active={false} k={k} />}
              <text x={a.x + 24 * k} y={a.z + 34 * k} className={isActive ? 'pv-num on' : 'pv-num'} style={{ fontSize: 30 * k }}>
                {p.id}
              </text>
              <rect x={a.x - 40 * k} y={a.z - 40 * k} width={80 * k} height={80 * k} className="pv-hit" />
            </g>
          )
        })}
        <CameraGlyph at={cam} active k={k} />

        {/* 朱孝廉 */}
        {live.actor && (
          <g transform={`translate(${live.actor.x} ${zhu.z})`}>
            <ellipse rx={24 * k} ry={12 * k} className="pv-actor" style={{ strokeWidth: 2.5 * k }} />
            <text y={34 * k} className="pv-label center" style={{ fontSize: 26 * k }}>
              朱孝廉　z = {zhu.z}
            </text>
          </g>
        )}

        <defs>
          <marker id="pv-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" className="pv-arrowhead" />
          </marker>
        </defs>
      </svg>
      <div className="pv-readout">
        机位 {activeId}：x = {Math.round(cam.x)}，高 {Math.round(cam.y)}，距画片 {Math.round(cam.z - back.z)} cm
      </div>
    </div>
  )
}
