// 两个视图：镜头画面（摄影机实际拍到的，就是成片）和拆解视图（从旁边看画片和摄影机在空间里的位置）。
import { Suspense, useLayoutEffect, useMemo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Grid, Line, OrbitControls } from '@react-three/drei'
import type { Vec3 } from '../scene/types'
import { FOV_DEG, halfExtent } from '../shots/geometry'
import { GradePass } from './GradePass'
import { ShotLayers, cardCorners, layerPlacement, type Spread } from './layers'
import type { FilmShot } from './types'

/** 摄影机按格取位，视线朝 -z，与画片垂直 */
function ShotCamera({ at }: { at: Vec3 }) {
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    camera.position.set(at.x, at.y, at.z)
    camera.lookAt(at.x, at.y, at.z - 1)
    camera.updateMatrixWorld()
    invalidate()
  }, [camera, invalidate, at.x, at.y, at.z])
  return null
}

/** 贴图都加载完、画出第一格后打标记；截图和逐格导出据此等待 */
function ReadyFlag({ name }: { name: string }) {
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    invalidate()
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        document.body.dataset[name] = '1'
      })
    })
    return () => {
      cancelAnimationFrame(id)
      delete document.body.dataset[name]
    }
  }, [invalidate, name])
  return null
}

/** Take over rendering while the scene suspends so the preserved canvas still shows the last complete frame. */
function HoldLastFrame() {
  useFrame(() => {}, 1)
  return null
}

export function ShotView({ shot, frame, dpr, reportReady = true, children }: { shot: FilmShot; frame: number; dpr?: number; reportReady?: boolean; children?: React.ReactNode }) {
  const cam = shot.camera(frame)
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={dpr ?? [1, 2]}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      camera={{ fov: FOV_DEG, near: 1, far: 5000, position: [cam.x, cam.y, cam.z] }}
      // 尺寸一变马上重新量。默认要等尺寸停下 50 毫秒才量，“只看片”放大那 0.5 秒里画面会一直停在小尺寸（12/3）
      resize={{ debounce: 0 }}
    >
      <color attach="background" args={['#111']} />
      {children}
      <Suspense fallback={<HoldLastFrame />}>
        <ShotCamera at={cam} />
        <ShotLayers shot={shot} frame={frame} />
        {shot.grade && <GradePass grade={shot.grade} />}
        {reportReady && <ReadyFlag name="shotReady" />}
      </Suspense>
    </Canvas>
  )
}

/** 拆解视图里的摄影机：机身和视野四棱锥，视野画到最远那张画片上 */
function CameraRig({ at, farZ, minSize }: { at: Vec3; farZ: number; minSize: number }) {
  const d = at.z - farZ
  const { halfWidth: hw, halfHeight: hh } = halfExtent(d)
  const c: [number, number, number][] = [
    [at.x - hw, at.y - hh, farZ],
    [at.x + hw, at.y - hh, farZ],
    [at.x + hw, at.y + hh, farZ],
    [at.x - hw, at.y + hh, farZ],
  ]
  const o: [number, number, number] = [at.x, at.y, at.z]
  const body = Math.max(d * 0.045, minSize)
  return (
    <group>
      <Line points={[...c, c[0]]} color="#e8553f" lineWidth={2} />
      {c.map((p, i) => (
        <Line key={i} points={[o, p]} color="#e8553f" lineWidth={1} dashed dashSize={body * 0.6} gapSize={body * 0.4} />
      ))}
      <mesh position={[at.x, at.y, at.z + body * 0.7]}>
        <boxGeometry args={[body * 1.6, body * 1.1, body * 1.4]} />
        <meshBasicMaterial color="#d8cfb8" />
      </mesh>
      <mesh position={[at.x, at.y, at.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[body * 0.35, body * 0.45, body * 0.6, 20]} />
        <meshBasicMaterial color="#e8553f" />
      </mesh>
    </group>
  )
}

function useShotBounds(shot: FilmShot, spread: Spread | undefined) {
  return useMemo(() => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity
    for (const l of shot.layers) {
      const p = layerPlacement(l, 0, spread)
      x0 = Math.min(x0, p.x - p.w / 2); x1 = Math.max(x1, p.x + p.w / 2)
      y0 = Math.min(y0, p.y - p.h / 2); y1 = Math.max(y1, p.y + p.h / 2)
      z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z)
    }
    let camZ = -Infinity
    for (let f = 0; f < shot.frames; f += 6) camZ = Math.max(camZ, shot.camera(f).z)
    return { x0, x1, y0, y1, z0, z1, camZ }
  }, [shot, spread])
}

function BreakdownScene({ shot, frame, spread }: { shot: FilmShot; frame: number; spread?: Spread }) {
  const b = useShotBounds(shot, spread)
  const cam = shot.camera(frame)
  const w = b.x1 - b.x0
  // 初始视角对准摄影机工作的那一块：取镜头中间那一格的摄影机，看它和它拍到的范围
  const mid = shot.camera(Math.floor(shot.frames / 2))
  const reach = halfExtent(mid.z - b.z0).halfWidth * 2
  const target: [number, number, number] = shot.breakdownView?.target ?? [mid.x, mid.y, b.z0 + (mid.z - b.z0) * 0.55]
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  // 从左前上方斜看：画片在左后方、摄影机在右前方，两样都在画面里
  useLayoutEffect(() => {
    const span = Math.max(reach, mid.z - b.z0) * 1.6
    const pos = shot.breakdownView?.position
    if (pos) camera.position.set(...pos)
    else camera.position.set(target[0] - span * 0.8, target[1] + span * 0.42, target[2] + span * 0.75)
    camera.lookAt(...target)
    camera.updateMatrixWorld()
    invalidate()
    // 只在换镜头时重设
  }, [shot.id])
  return (
    <>
      <OrbitControls target={target} makeDefault enableDamping={false} />
      {/* 地面网格先画，画片画在它上面（画片不写深度，后画的网格会透到画片上） */}
      <Grid
        renderOrder={-1}
        position={[target[0], b.y0 - 0.5, target[2]]}
        args={[w * 3, (b.camZ - b.z0) * 3]}
        cellSize={10}
        sectionSize={50}
        cellColor="#6b6255"
        sectionColor="#8a7e6c"
        fadeDistance={w * 4}
        infiniteGrid
      />
      <ShotLayers shot={shot} frame={frame} spread={spread} doubleSided />
      {/* 每层的外框，看清每张画片的边 */}
      {shot.layers.map((l) => {
        const c = cardCorners(layerPlacement(l, frame, spread))
        const pts = [...c, c[0]]
        return <Line key={l.id} points={pts} color="#d8cfb8" lineWidth={1} transparent opacity={0.6} />
      })}
      <CameraRig at={cam} farZ={b.z0} minSize={0.8} />
      <ReadyFlag name="breakdownReady" />
    </>
  )
}

export function BreakdownView({ shot, frame, spread }: { shot: FilmShot; frame: number; spread?: Spread }) {
  return (
    <Canvas flat frameloop="demand" dpr={[1, 2]} camera={{ fov: 35, near: 1, far: 20000 }}>
      <color attach="background" args={['#24201b']} />
      <Suspense fallback={null}>
        <BreakdownScene shot={shot} frame={frame} spread={spread} />
      </Suspense>
    </Canvas>
  )
}
