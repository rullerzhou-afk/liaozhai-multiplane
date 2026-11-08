import { Suspense, useLayoutEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { SRGBColorSpace, type Texture } from 'three'
import { allTextureUrls, shotOf } from '../scene'
import { zhu } from '../scene/actors'
import type { Layer, ShotState } from '../scene/types'
import { FOV_DEG } from '../shots/geometry'
import { SHOT_FRAMES } from '../shots/constants'
import { activeCameraId, activeSceneId, useStudio } from '../store'
import { FilmPass } from './FilmPass'

function useActiveShot() {
  const sceneId = useStudio(activeSceneId)
  const cameraId = useStudio(activeCameraId)
  const frame = useStudio((s) => s.frame)
  const { scene, preset } = shotOf(sceneId, cameraId)
  return { scene, preset, state: preset.evaluate(frame) }
}

const toSRGB = (t: Texture | Texture[]) => {
  for (const tex of Array.isArray(t) ? t : [t]) tex.colorSpace = SRGBColorSpace
}

// 一次加载所有场景的贴图，切场景时不闪
useTexture.preload(allTextureUrls(zhu.frames))

/** 摄影机按帧取位，视线朝 -z，与画片垂直 */
function ShotCamera({ state }: { state: ShotState }) {
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  const { x, y, z } = state.camera
  useLayoutEffect(() => {
    camera.position.set(x, y, z)
    camera.lookAt(x, y, z - 1)
    camera.updateMatrixWorld()
    invalidate()
  }, [camera, invalidate, x, y, z])
  return null
}

function Plate({ layer }: { layer: Layer }) {
  const map = useTexture(layer.url, toSRGB)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => invalidate(), [map, invalidate])
  return (
    <mesh position={[layer.x, layer.y, layer.z]}>
      <planeGeometry args={[layer.width, layer.height]} />
      <meshBasicMaterial map={map} transparent alphaTest={0.01} toneMapped={false} />
    </mesh>
  )
}

function Zhu({ actor }: { actor: NonNullable<ShotState['actor']> }) {
  const maps = useTexture(zhu.frames, toSRGB)
  const invalidate = useThree((s) => s.invalidate)
  const map = maps[actor.pose]
  useLayoutEffect(() => invalidate(), [map, invalidate])
  return (
    <mesh position={[actor.x, zhu.footY - zhu.footOffset + zhu.height / 2, zhu.z]}>
      <planeGeometry args={[zhu.width, zhu.height]} />
      <meshBasicMaterial map={map} transparent alphaTest={0.01} toneMapped={false} />
    </mesh>
  )
}

/** 仅开发模式：贴图加载完并画出第一帧后打标记，截图脚本据此等待 */
function ReadyFlag() {
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    if (!import.meta.env.DEV) return
    invalidate()
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.body.dataset.sceneReady = '1'
      }),
    )
    return () => cancelAnimationFrame(id)
  }, [invalidate])
  return null
}

function Stage() {
  const { scene, state } = useActiveShot()
  return (
    <>
      <ShotCamera state={state} />
      {scene.layers.map((l) => (
        <Plate key={l.id} layer={l} />
      ))}
      {state.actor && <Zhu actor={state.actor} />}
      <ReadyFlag />
    </>
  )
}

function Overlay() {
  const { scene, preset } = useActiveShot()
  const frame = useStudio((s) => s.frame)
  const mode = useStudio((s) => s.mode)
  const playIndex = useStudio((s) => s.playIndex)
  const total = useStudio((s) => s.takes.length)
  return (
    <div className="cv-overlay">
      <div className="cv-tag">
        {scene.name} · 机位 {preset.id} {preset.name}
        {mode === 'playback' && (
          <span className="cv-sub">
            片段 {playIndex + 1} / {total}
          </span>
        )}
      </div>
      {mode === 'recording' && <div className="cv-rec">● REC</div>}
      {mode === 'playback' && <div className="cv-play">▶ 播放全片</div>}
      {scene.placeholder && <div className="cv-placeholder">占位</div>}
      <div className="cv-frame">
        帧 {String(frame + 1).padStart(2, '0')} / {SHOT_FRAMES}
      </div>
    </div>
  )
}

export function CameraView() {
  const filmOn = useStudio((s) => s.film.enabled)
  return (
    <div className="camera-view">
      <Canvas
        flat
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ fov: FOV_DEG, near: 10, far: 5000, position: [0, 230, 600] }}
      >
        <color attach="background" args={['#1b1712']} />
        <Suspense fallback={null}>
          <Stage />
        </Suspense>
        {filmOn && <FilmPass />}
      </Canvas>
      <Overlay />
    </div>
  )
}
