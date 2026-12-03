// 多层摄影台：从旁边看画片和摄影机在空间里的位置。可以拖着转，点画片或轨道选中一层。
// 画片本身用 film/layers 里的组件，和镜头画面是同一套。
import { memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Grid, Html, Line, OrbitControls } from '@react-three/drei'
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, PerspectiveCamera, SRGBColorSpace, Vector3, VideoTexture } from 'three'
import type { Vec3 } from '../scene/types'
import { FOV_DEG, halfExtent } from '../shots/geometry'
import { ShotLayers, cardCorners, layerPlacement, type Spread } from '../film/layers'
import type { FilmShot } from '../film/types'
import { useLang, useT } from './i18n'
import { endReveal, filmVideo, useStudio, type RevealKind } from './store'
import { useCopy } from './copy'
import { LYRIC_EN, LYRIC_ZH, drawLyric, lyricAt, type LyricNow } from './lyrics'
import { useFontsReady } from './LyricOverlay'

const STAGE_FOV = 35
/** 拆开演示的节奏（秒）：先停在和镜头画面一样的正面，再转到侧面、层距拉开，最后停一会儿 */
const REVEAL = {
  full: { hold: 0.7, move: 2.6, rest: 0.9 },
  quick: { hold: 0.25, move: 1.4, rest: 0 },
} satisfies Record<RevealKind, { hold: number; move: number; rest: number }>
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
/** 已经演过的那一次；两个摄影台窗口、重新挂载都不重演 */
let playedReveal = 0


function bounds(shot: FilmShot, spread: Spread | undefined) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity
  for (const l of shot.layers) {
    const p = layerPlacement(l, 0, spread)
    x0 = Math.min(x0, p.x - p.w / 2); x1 = Math.max(x1, p.x + p.w / 2)
    y0 = Math.min(y0, p.y - p.h / 2); y1 = Math.max(y1, p.y + p.h / 2)
    z0 = Math.min(z0, p.z)
  }
  let camZ = -Infinity
  for (let f = 0; f < shot.frames; f += 6) camZ = Math.max(camZ, shot.camera(f).z)
  return { x0, x1, y0, y1, z0, camZ }
}

/** 摄影机：机身和视野四棱锥，视野画到最远那张画片上 */
function CameraRig({ at, farZ }: { at: Vec3; farZ: number }) {
  const d = at.z - farZ
  const { halfWidth: hw, halfHeight: hh } = halfExtent(d)
  const c: [number, number, number][] = [
    [at.x - hw, at.y - hh, farZ],
    [at.x + hw, at.y - hh, farZ],
    [at.x + hw, at.y + hh, farZ],
    [at.x - hw, at.y + hh, farZ],
  ]
  const o: [number, number, number] = [at.x, at.y, at.z]
  const body = Math.max(d * 0.045, 0.8)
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

/** 一张画片的外框和点击范围 */
function LayerFrame({ corners, name, selected, dimmed, hidden, onPick }: {
  corners: [number, number, number][]
  name: string
  selected: boolean
  dimmed: boolean
  /** 关了小眼睛：画片不画，只留一圈淡淡的虚线框，也不挡着点后面的画片 */
  hidden: boolean
  onPick: () => boolean
}) {
  const key = corners.flat().map((v) => v.toFixed(2)).join(',')
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    return g
    // 四个角变了才重建
  }, [key])
  useEffect(() => () => geometry.dispose(), [geometry])
  if (hidden) {
    const edge = Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1], corners[1][2] - corners[0][2])
    return (
      <>
        <Line
          points={[...corners, corners[0]]}
          color={selected ? '#ffd27a' : '#d8cfb8'}
          lineWidth={selected ? 2 : 1}
          transparent
          opacity={selected ? 0.8 : 0.28}
          dashed
          dashSize={edge / 40}
          gapSize={edge / 60}
        />
        {selected && (
          <Html position={corners[3]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            <div className="st-tag3d off">{name}</div>
          </Html>
        )}
      </>
    )
  }
  return (
    <>
      <mesh
        geometry={geometry}
        onClick={(e) => {
          // 拖着转台子时，按下和松开都落在同一张画片上也会算一次点击：挪动超过几像素的不算
          if (e.delta > 4) return
          // 已经选中的这张再点一下，让给它后面那张
          if (onPick()) e.stopPropagation()
        }}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={DoubleSide} />
      </mesh>
      <Line
        points={[...corners, corners[0]]}
        color={selected ? '#ffd27a' : '#d8cfb8'}
        lineWidth={selected ? 3 : 1}
        transparent
        opacity={selected ? 1 : dimmed ? 0.22 : 0.6}
        renderOrder={selected ? 999 : 0}
        depthTest={!selected}
      />
      {selected && (
        <Html position={corners[3]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div className="st-tag3d">{name}</div>
        </Html>
      )}
    </>
  )
}

/**
 * 歌词玻璃（鹿鹿 12/2）：离摄影机最近的一块，跟着摄影机走，摆在摄影机和最近那张画片之间；
 * 大小正好铺满摄影机在那个距离上看到的范围，所以从摄影机看过去，题签的位置和镜头画面上一样。
 * 英文界面再多一块英文的，比中文那块更靠近摄影机一点。
 */
function LyricGlasses({ shot, frame, spread, guides }: { shot: FilmShot; frame: number; spread?: Spread; guides: boolean }) {
  const c = useCopy()
  const lang = useLang((s) => s.lang)
  const time = useStudio((s) => s.time)
  const selected = useStudio((s) => s.selectedLayer)
  const hidden = useStudio((s) => s.hidden)
  const cam = shot.camera(frame)
  let near = -Infinity
  for (const l of shot.layers) near = Math.max(near, layerPlacement(l, frame, spread).z)
  // 摆在摄影机到最近那张画片的六成半处：比所有画片都近，又大到在台子上看得见
  const d = Math.max(2, (cam.z - near) * 0.65)
  const now = lyricAt(time)
  const withEn = lang === 'en'
  const glasses = withEn
    ? [{ id: LYRIC_ZH, name: c.lyricZh, d }, { id: LYRIC_EN, name: c.lyricEn, d: d * 0.75 }]
    : [{ id: LYRIC_ZH, name: c.lyricZh, d }]
  return (
    <>
      {glasses.map((g) => (
        <LyricGlass
          key={g.id}
          id={g.id}
          name={g.name}
          at={cam}
          d={g.d}
          now={now}
          withEn={withEn}
          guides={guides}
          selected={selected === g.id}
          dimmed={selected !== null && selected !== g.id}
          hidden={hidden.includes(g.id)}
        />
      ))}
    </>
  )
}

function LyricGlass({ id, name, at, d, now, withEn, guides, selected, dimmed, hidden }: {
  id: string
  name: string
  at: Vec3
  d: number
  now: LyricNow | null
  withEn: boolean
  guides: boolean
  selected: boolean
  dimmed: boolean
  hidden: boolean
}) {
  const invalidate = useThree((s) => s.invalidate)
  const fonts = useFontsReady()
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1280
    canvas.height = 720
    const t = new CanvasTexture(canvas)
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  // 换句、换角、换语言时重画玻璃上的题签
  const key = now ? `${now.index}|${now.spot}` : ''
  useEffect(() => {
    const canvas = texture.image as HTMLCanvasElement
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (now) drawLyric(ctx, canvas.width, canvas.height, now.lyric, now.spot, { zh: id === LYRIC_ZH, en: id === LYRIC_EN, withEn })
    texture.needsUpdate = true
    invalidate()
  }, [key, withEn, fonts, texture])
  const { halfWidth: hw, halfHeight: hh } = halfExtent(d)
  const z = at.z - d
  const corners: [number, number, number][] = [
    [at.x - hw, at.y - hh, z],
    [at.x + hw, at.y - hh, z],
    [at.x + hw, at.y + hh, z],
    [at.x - hw, at.y + hh, z],
  ]
  return (
    <>
      {!hidden && (
        <mesh position={[at.x, at.y, z]} scale={[hw * 2, hh * 2, 1]} renderOrder={10}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={texture} transparent opacity={now ? now.alpha : 0} depthWrite={false} side={DoubleSide} toneMapped={false} />
        </mesh>
      )}
      {guides && (
        <LayerFrame
          corners={corners}
          name={name}
          selected={selected}
          dimmed={dimmed}
          hidden={hidden}
          onPick={() => {
            const s = useStudio.getState()
            if (s.selectedLayer === id) return false
            s.selectLayer(id)
            return true
          }}
        />
      )}
    </>
  )
}

interface View {
  target: Vector3
  home: Vector3
  front: Vector3
}

/** 视角：换镜头时摆到从左前上方斜看的位置，之后随用户拖动 */
function useStageView(key: string, view: View) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3; update: () => void } | null
  useLayoutEffect(() => {
    camera.position.copy(view.home)
    camera.lookAt(view.target)
    camera.updateMatrixWorld()
    if (controls) {
      controls.target.copy(view.target)
      controls.update()
    }
  }, [key, controls])
}

/** 还没拆的镜头：摄影台上只有一张画，放的是整片视频里的这一镜 */
const HOLD_W = 160
const HOLD_H = 90
function PlaceholderScene({ slotKey }: { slotKey: string }) {
  const texture = useMemo(() => {
    if (!filmVideo.el) return null
    const t = new VideoTexture(filmVideo.el)
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
  useEffect(() => () => texture?.dispose(), [texture])
  const camZ = HOLD_W / 2 / halfExtent(1).halfWidth
  const view = useMemo<View>(() => {
    const target = new Vector3(0, 0, camZ * 0.5)
    const span = camZ * 1.5
    const home = new Vector3(target.x - span * 0.8, target.y + span * 0.42, target.z + span * 0.75)
    return { target, home, front: new Vector3(0, 0, target.z + home.distanceTo(target)) }
  }, [camZ])
  useStageView(slotKey, view)
  const c: [number, number, number][] = [
    [-HOLD_W / 2, -HOLD_H / 2, 0],
    [HOLD_W / 2, -HOLD_H / 2, 0],
    [HOLD_W / 2, HOLD_H / 2, 0],
    [-HOLD_W / 2, HOLD_H / 2, 0],
  ]
  return (
    <>
      <OrbitControls makeDefault enableDamping={false} />
      <Grid
        renderOrder={-1}
        position={[0, -HOLD_H / 2 - 0.5, camZ / 2]}
        args={[HOLD_W * 3, camZ * 3]}
        cellSize={10}
        sectionSize={50}
        cellColor="#4a4238"
        sectionColor="#6e6252"
        fadeDistance={HOLD_W * 4}
        infiniteGrid
      />
      <mesh>
        <planeGeometry args={[HOLD_W, HOLD_H]} />
        {texture ? <meshBasicMaterial map={texture} toneMapped={false} side={DoubleSide} /> : <meshBasicMaterial color="#111" side={DoubleSide} />}
      </mesh>
      <Line points={[...c, c[0]]} color="#d8cfb8" lineWidth={1} transparent opacity={0.6} />
      <CameraRig at={{ x: 0, y: 0, z: camZ }} farZ={0} />
    </>
  )
}

function Scene({ shot, frame, spread, active }: { shot: FilmShot; frame: number; spread?: Spread; active: boolean }) {
  const tr = useT()
  const selected = useStudio((s) => s.selectedLayer)
  const revealing = useStudio((s) => s.revealing)
  const hidden = useStudio((s) => s.hidden)
  // 关了小眼睛的画片不在摄影台上画（镜头画面那边在 Studio 里一样去掉）。视角、摄影机还按整镜算，关掉一张不会让台子跳
  const onStand = useMemo(
    () => (hidden.length ? { ...shot, layers: shot.layers.filter((l) => !hidden.includes(l.id)) } : shot),
    [shot, hidden],
  )
  const b = useMemo(() => bounds(shot, spread), [shot, spread])
  const cam = shot.camera(frame)
  const w = b.x1 - b.x0
  // 和工作台的拆解视图一样：对准镜头中间那一格的摄影机和它拍到的范围，从左前上方斜看
  const view = useMemo(() => {
    const mid = shot.camera(Math.floor(shot.frames / 2))
    const reach = halfExtent(mid.z - b.z0).halfWidth * 2
    const target = new Vector3(...(shot.breakdownView?.target ?? [mid.x, mid.y, b.z0 + (mid.z - b.z0) * 0.55]))
    const span = Math.max(reach, mid.z - b.z0) * 1.6
    const home = shot.breakdownView?.position
      ? new Vector3(...shot.breakdownView.position)
      : new Vector3(target.x - span * 0.8, target.y + span * 0.42, target.z + span * 0.75)
    // 正面：和成片摄影机同一个方向，退到能看全
    const front = new Vector3(mid.x, mid.y, target.z + home.distanceTo(target))
    return { target, home, front }
  }, [shot, b])
  useStageView(shot.id, view)

  // ───── 拆开演示 ─────
  // 起点：摄影台的视角放在这一格的摄影机上、视野和镜头画面一样，层距是真实的，看上去就是那张画。
  // 然后转到平时的斜侧视角，层距同时拉到放大后的样子（有放大的镜头），画片外框和摄影机在半路出现。
  const reveal = useStudio((s) => s.reveal)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3; update: () => void } | null
  const invalidate = useThree((s) => s.invalidate)
  const tween = useRef<{ t0: number; kind: RevealKind; from: Vector3; fromTarget: Vector3 } | null>(null)
  const aim = useMemo(() => new Vector3(), [])
  /** 层距拉开到几成：0 是真实层距，1 是放大后的 */
  const [opened, setOpened] = useState(1)
  /** 画片外框、地面网格和摄影机：正面那一段先藏着 */
  const [guides, setGuides] = useState(true)
  useLayoutEffect(() => {
    if (!active || !reveal || reveal.id === playedReveal || !useStudio.getState().revealing) return
    playedReveal = reveal.id
    const at = shot.camera(frame)
    const from = new Vector3(at.x, at.y, at.z)
    const fromTarget = new Vector3(at.x, at.y, Math.min(view.target.z, at.z - 50))
    tween.current = { t0: performance.now(), kind: reveal.kind, from, fromTarget }
    camera.position.copy(from)
    camera.fov = FOV_DEG
    camera.updateProjectionMatrix()
    camera.lookAt(fromTarget)
    setOpened(0)
    setGuides(false)
    invalidate()
  }, [reveal?.id, active, shot.id])
  useFrame(() => {
    const tw = tween.current
    if (!tw) return
    const spec = REVEAL[tw.kind]
    const skipped = !useStudio.getState().revealing
    const sec = (performance.now() - tw.t0) / 1000
    const u = skipped ? 1 : clamp01((sec - spec.hold) / spec.move)
    const e = easeInOut(u)
    camera.position.lerpVectors(tw.from, view.home, e)
    aim.lerpVectors(tw.fromTarget, view.target, e)
    camera.fov = FOV_DEG + (STAGE_FOV - FOV_DEG) * e
    camera.updateProjectionMatrix()
    if (controls) {
      controls.target.copy(aim)
      controls.update()
    } else camera.lookAt(aim)
    const k = easeInOut(clamp01((u - 0.12) / 0.7))
    setOpened(k)
    if (u > 0.45) setGuides(true)
    if (skipped || sec >= spec.hold + spec.move + spec.rest) {
      tween.current = null
      setOpened(1)
      setGuides(true)
      endReveal()
      return
    }
    invalidate()
  })
  const shown = useMemo(
    () => (spread && opened < 1 ? { factor: 1 + (spread.factor - 1) * opened, ref: spread.ref } : spread),
    [spread, opened],
  )

  return (
    <>
      <OrbitControls makeDefault enableDamping={false} enabled={!revealing} />
      <Grid
        visible={guides}
        renderOrder={-1}
        position={[view.target.x, b.y0 - 0.5, view.target.z]}
        args={[w * 3, (b.camZ - b.z0) * 3]}
        cellSize={10}
        sectionSize={50}
        cellColor="#4a4238"
        sectionColor="#6e6252"
        fadeDistance={w * 4}
        infiniteGrid
      />
      <ShotLayers shot={onStand} frame={frame} spread={shown} doubleSided />
      {guides && shot.layers.map((l) => (
        <LayerFrame
          key={l.id}
          corners={cardCorners(layerPlacement(l, frame, shown))}
          name={tr.d(l.name)}
          selected={selected === l.id}
          dimmed={selected !== null && selected !== l.id}
          hidden={hidden.includes(l.id)}
          onPick={() => {
            const s = useStudio.getState()
            if (s.selectedLayer === l.id) return false
            s.selectLayer(l.id)
            return true
          }}
        />
      ))}
      <LyricGlasses shot={shot} frame={frame} spread={shown} guides={guides} />
      {guides && <CameraRig at={cam} farZ={b.z0} />}
    </>
  )
}

export const Stage = memo(function Stage({ shot, frame, spreadOn, slotKey, active = true, children }: { shot?: FilmShot; frame: number; spreadOn: boolean; slotKey: string; active?: boolean; children?: React.ReactNode }) {
  const spread = useMemo(() => shot?.spread && spreadOn
    ? { factor: shot.spread, ref: shot.camera(shot.frames - 1) } : undefined, [shot, spreadOn])
  return (
    // resize：尺寸一变马上重新量，拆开演示放大那 0.5 秒里画面不停在小尺寸（默认要等尺寸停下 50 毫秒才量，12/3）
    <Canvas flat frameloop={shot ? 'demand' : 'always'} dpr={[1, 2]} camera={{ fov: 35, near: 1, far: 20000 }} resize={{ debounce: 0 }} onPointerMissed={() => useStudio.getState().selectLayer(null)}>
      <color attach="background" args={['#1a1714']} />
      {children}
      <Suspense fallback={null}>{shot ? <Scene shot={shot} frame={frame} spread={spread} active={active} /> : <PlaceholderScene slotKey={slotKey} />}</Suspense>
    </Canvas>
  )
})
