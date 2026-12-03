// 新手引导（鹿鹿 12/2）：第一次进摄影台，三步告诉人：台子能转、点一行或一张画片能看是哪张、小眼睛能把画片藏起来。
// 只是盖一层暗色，不挡操作，边看边能试。看过一次记在本机，顶栏的“怎么用”可以再打开；网址带 ?tour 每次进来都放。
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useCopy } from './copy'
import { slotAt } from './slots'
import { useStudio } from './store'
import { isPhone } from './phone'

const SEEN_KEY = 'studio-tour-v1'
const FORCE = new URLSearchParams(location.search).has('tour')
/** 这一页已经自动放过一次了：关掉后不再自己弹出来 */
let autoShown = false

function seen() {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}
function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* 存不了就算了 */
  }
}

type Side = 'left' | 'right' | 'top' | 'bottom'
/**
 * 每一步照亮哪几块、说明卡贴着第一块放在哪一边。
 * 第二步连摄影台一起照亮，第三步再加上左边的镜头画面：点一行、关小眼睛时，变化要看得见。
 */
const STEPS: { targets: string[]; side: Side[] }[] = [
  { targets: ['.st-stage'], side: ['left', 'bottom'] },
  { targets: ['.tk-layers .tk-layer', '.st-stage'], side: ['top', 'right'] },
  { targets: ['.tk-layers .tk-layer .tk-eye', '.st-shot', '.st-stage'], side: ['top', 'right'] },
]

interface Box { left: number; top: number; width: number; height: number }

/** 几个元素合起来的范围，放宽一点，压在窗口里面 */
function measure(selector: string): Box | null {
  const els = document.querySelectorAll<HTMLElement>(selector)
  if (!els.length) return null
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
  els.forEach((el) => {
    const x = el.getBoundingClientRect()
    if (!x.width || !x.height) return
    l = Math.min(l, x.left); t = Math.min(t, x.top); r = Math.max(r, x.right); b = Math.max(b, x.bottom)
  })
  if (l === Infinity) return null
  const pad = 6
  l = Math.max(4, l - pad); t = Math.max(4, t - pad)
  r = Math.min(innerWidth - 4, r + pad); b = Math.min(innerHeight - 4, b + pad)
  return { left: l, top: t, width: r - l, height: b - t }
}

const CARD_W = 340
const GAP = 16

/** 说明卡放在照亮那块的哪一边：按顺序找第一个放得下的，都放不下就放在里面靠下 */
function place(box: Box, sides: Side[], cardH: number) {
  const fits: Record<Side, () => { left: number; top: number } | null> = {
    left: () => (box.left - GAP - CARD_W >= 8 ? { left: box.left - GAP - CARD_W, top: box.top + 24 } : null),
    right: () => (box.left + box.width + GAP + CARD_W <= innerWidth - 8 ? { left: box.left + box.width + GAP, top: box.top + box.height / 2 - cardH / 2 } : null),
    top: () => (box.top - GAP - cardH >= 8 ? { left: box.left + 12, top: box.top - GAP - cardH } : null),
    bottom: () => (box.top + box.height + GAP + cardH <= innerHeight - 8 ? { left: box.left + 12, top: box.top + box.height + GAP } : null),
  }
  let at: { left: number; top: number } | null = null
  for (const s of sides) if ((at = fits[s]())) break
  at ??= { left: box.left + 24, top: box.top + box.height - cardH - 24 }
  return {
    left: Math.min(innerWidth - CARD_W - 8, Math.max(8, at.left)),
    top: Math.min(innerHeight - cardH - 8, Math.max(8, at.top)),
  }
}

export function Tour() {
  const open = useStudio((s) => s.tour)
  const phase = useStudio((s) => s.phase)
  const cinema = useStudio((s) => s.cinema)
  const revealing = useStudio((s) => s.revealing)

  // 第一次进摄影台：等版面摆好再弹出来
  useEffect(() => {
    if (open || autoShown || phase !== 'studio' || cinema || revealing) return
    if (!FORCE && seen()) return
    // 手机上不自己弹出来：说明卡是照电脑屏幕排的（12/3）
    if (isPhone()) return
    const timer = window.setTimeout(() => {
      const s = useStudio.getState()
      if (s.phase !== 'studio' || s.cinema || s.revealing) return
      autoShown = true
      useStudio.setState({ tour: true })
    }, 900)
    return () => window.clearTimeout(timer)
  }, [open, phase, cinema, revealing])

  // 看整片、回画壁时收起来
  useEffect(() => {
    if (open && (phase !== 'studio' || cinema)) useStudio.setState({ tour: false })
  }, [open, phase, cinema])

  if (!open || phase !== 'studio') return null
  return <TourSteps />
}

function TourSteps() {
  const c = useCopy()
  const [step, setStep] = useState(0)
  const [boxes, setBoxes] = useState<Box[]>([])
  const [cardH, setCardH] = useState(200)
  const card = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  // 只订这一镜是哪个，不跟着每一格重画
  const shot = useStudio((s) => slotAt(s.time).shot)
  const last = STEPS.length - 1
  const text = c.tourSteps[step]

  const close = () => {
    markSeen()
    useStudio.setState({ tour: false })
  }

  // 跟着版面走：轨道载入、窗口变大小时照亮的那块跟着挪
  useLayoutEffect(() => {
    let raf = 0
    let prev = ''
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const list = STEPS[step].targets.map(measure).filter((b): b is Box => b !== null)
      const key = list.map((b) => `${b.left.toFixed(0)},${b.top.toFixed(0)},${b.width.toFixed(0)},${b.height.toFixed(0)}`).join('|')
      if (key !== prev) {
        prev = key
        setBoxes(list)
      }
      const h = card.current?.offsetHeight
      if (h) setCardH((old) => (Math.abs(old - h) > 1 ? h : old))
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [step])

  // 第二步替人点一下最近的那张画片，摄影台上就亮出来；走开时放回去
  useEffect(() => {
    if (step !== 1 || !shot) return
    const id = shot.layers[shot.layers.length - 1]?.id
    if (!id) return
    const before = useStudio.getState().selectedLayer
    useStudio.getState().selectLayer(id)
    return () => {
      if (useStudio.getState().selectedLayer === id) useStudio.getState().selectLayer(before)
    }
  }, [step, shot])

  useEffect(() => next.current?.focus(), [step])

  // Esc 关掉；回车下一步。先截住，不让它们落到摄影台的快捷键上
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'Enter' && document.activeElement?.closest('.tour-card') == null) {
        if (step < last) setStep(step + 1)
        else close()
      } else return
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [step])

  const box = boxes[0]
  const at = box ? place(box, STEPS[step].side, cardH) : { left: innerWidth / 2 - CARD_W / 2, top: innerHeight / 2 - cardH / 2 }
  return (
    <div className="tour" aria-live="polite">
      {/* 暗色一层，照亮的几块挖空；金框单独画 */}
      <svg className="tour-dim" width="100%" height="100%" aria-hidden>
        <defs>
          <mask id="tour-mask">
            <rect width="100%" height="100%" fill="white" />
            {boxes.map((b, i) => (
              <rect key={i} className="tour-cut" x={b.left} y={b.top} width={b.width} height={b.height} rx="8" fill="black" />
            ))}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(10, 8, 6, 0.6)" mask="url(#tour-mask)" />
      </svg>
      {boxes.map((b, i) => <div key={i} className="tour-hole" style={b} />)}
      {box && step === 0 && (
        <div className="tour-gesture" style={{ left: box.left + box.width / 2, top: box.top + box.height * 0.8 }} aria-hidden>
          <svg viewBox="0 0 120 60" width="120" height="60">
            <path d="M20 40 Q60 8 100 40" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5" />
            <path d="M14 33l6 7 8-4M106 33l-6 7-8-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <i />
        </div>
      )}
      <div ref={card} className="tour-card" role="dialog" aria-labelledby="tour-title" style={{ left: at.left, top: at.top, width: CARD_W }}>
        <p className="tour-count">{step + 1} / {STEPS.length}</p>
        <h3 id="tour-title">{text.title}</h3>
        <p>{text.body}</p>
        {text.tips.length > 0 && (
          <ul className="tour-tips">
            <li>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
                <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3.6-2.4 6-6 6h-.6c-2 0-3.4-.8-4.6-2.4L4.6 15a1.5 1.5 0 0 1 2.3-1.9L9 15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {text.tips[0]}
            </li>
            <li>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
                <rect x="7" y="3" width="10" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d="M12 7v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              {text.tips[1]}
            </li>
          </ul>
        )}
        <footer>
          <button className="tour-skip" onClick={close}>{c.tourSkip}</button>
          <span className="tour-dots" aria-hidden>
            {STEPS.map((_, i) => <i key={i} className={i === step ? 'on' : ''} />)}
          </span>
          {step > 0 && <button className="tour-back" onClick={() => setStep(step - 1)}>{c.tourBack}</button>}
          <button ref={next} className="tour-next" onClick={() => (step < last ? setStep(step + 1) : close())}>
            {step < last ? c.tourNext : c.tourDone}
          </button>
        </footer>
      </div>
    </div>
  )
}

/** 顶栏上的“怎么用”：再看一遍引导 */
export function TourButton({ className }: { className?: string }) {
  const c = useCopy()
  return (
    <button className={`cr-btn ${className ?? ''}`} onClick={() => useStudio.setState({ tour: true })}>
      {c.guide}
    </button>
  )
}
