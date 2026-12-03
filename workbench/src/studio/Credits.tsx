// 署名：封面和画壁底部一行小字，工作台顶栏一个按钮；点开是完整署名和 AI 声明。
// 写法照 assets/LICENSE.md；不写生成工具的名字。
import { useLayoutEffect, useRef, useState } from 'react'
import { AUTHOR, AUTHOR_HANDLE, AUTHOR_URL, useCopy } from './copy'

function CreditsDialog({ onClose }: { onClose: () => void }) {
  const c = useCopy()
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="cr-dialog"
      aria-labelledby="cr-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="cr-inner">
        <header>
          <h2 id="cr-title">{c.creditsTitle}</h2>
          <button autoFocus aria-label={c.close} onClick={onClose}>×</button>
        </header>
        <p className="cr-by">
          {c.madeBy} {AUTHOR} ·{' '}
          <a href={AUTHOR_URL} target="_blank" rel="noreferrer">github.com/{AUTHOR_HANDLE}</a>
        </p>
        <dl>
          {c.rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="cr-copy">© 2026 {AUTHOR}</p>
      </div>
    </dialog>
  )
}

/** 打开署名的按钮；line 为真时是一整行小字（封面、画壁底部用） */
export function Credits({ line, className }: { line?: boolean; className?: string }) {
  const c = useCopy()
  const [open, setOpen] = useState(false)
  return (
    <>
      {line ? (
        <p className={`cr-line ${className ?? ''}`}>
          <span>© 2026 {AUTHOR}</span>
          <a href={AUTHOR_URL} target="_blank" rel="noreferrer">github.com/{AUTHOR_HANDLE}</a>
          <span>{c.creditLine}</span>
          <button onClick={() => setOpen(true)}>{c.credits}</button>
        </p>
      ) : (
        <button className={`cr-btn ${className ?? ''}`} onClick={() => setOpen(true)}>{c.credits}</button>
      )}
      {open && <CreditsDialog onClose={() => setOpen(false)} />}
    </>
  )
}
