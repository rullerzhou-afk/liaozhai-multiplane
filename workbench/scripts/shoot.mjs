// 开发检查用：通过 Chrome 调试协议打开本地页面，等场景画好后截图。
// 用法：node scripts/shoot.mjs <页面地址> <输出目录>
// 需要先起 pnpm dev；Chrome 路径可用环境变量 CHROME 指定。
import { spawn } from 'node:child_process'
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [base, outDir] = process.argv.slice(2)
if (!base || !outDir) {
  console.error('用法：node scripts/shoot.mjs <页面地址> <输出目录>')
  process.exit(1)
}
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const port = 9333
const profile = await mkdtemp(join(tmpdir(), 'shoot-'))
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--hide-scrollbars',
    // 新版 Chrome 无头模式下，首次运行页和扩展的后台页会让调试命令卡住
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--window-size=1280,1000',
    'about:blank',
  ],
  { stdio: 'ignore' },
)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let target
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200)
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
    target = list.find((t) => t.type === 'page')
  } catch {}
}
if (!target) throw new Error('Chrome 调试端口没有响应')

const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
let seq = 0
const pending = new Map()
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data)
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg)
    pending.delete(msg.id)
  }
})
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq
    pending.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)))
    ws.send(JSON.stringify({ id, method, params }))
  })
const evaluate = async (expr) =>
  (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value

async function waitFor(expr, ms = 20000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await evaluate(expr)) return
    await sleep(100)
  }
  throw new Error(`等待超时：${expr}`)
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  await writeFile(join(outDir, `${name}.png`), Buffer.from(data, 'base64'))
  console.log('截图', name)
}

const clickText = (sel, text) =>
  evaluate(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.textContent.includes(${JSON.stringify(text)})); if (!b) return false; b.click(); return true })()`)

try {
  await mkdir(outDir, { recursive: true })
  await send('Page.enable')
  await send('Runtime.enable')

  const still = async (sceneId, cam, frame, film = false) => {
    await send('Page.navigate', { url: `${base}?still=${sceneId},${cam},${frame}${film ? ',film' : ''}` })
    await sleep(300)
    await waitFor(`document.body.dataset.sceneReady === '1'`)
    await sleep(400)
    await shot(`still-${sceneId}-cam${cam}-f${String(frame).padStart(2, '0')}${film ? '-film' : ''}`)
  }

  // 1. 每个场景每个机位的首帧、末帧（不加老电影效果，看取景）
  const sceneCams = { 'temple-before': [1, 2, 3], dream: [1, 2, 3], 'temple-after': [1, 2, 3] }
  for (const [sceneId, cams] of Object.entries(sceneCams)) {
    for (const cam of cams) {
      for (const frame of [0, 35]) await still(sceneId, cam, frame)
    }
  }
  console.log('取景越界：', JSON.stringify(await evaluate('window.__boundsIssues')))

  // 2. 老电影效果：同一帧开、关对照，再取相邻两帧看颗粒是否逐帧变化
  await still('temple-before', 3, 17, true)
  await still('temple-before', 3, 18, true)
  await still('dream', 3, 35, true)
  await still('dream', 3, 35, false)

  // 3. 流程：跨场景录两段，排序，播放全片
  await send('Page.navigate', { url: base })
  await sleep(300)
  await waitFor(`document.body.dataset.sceneReady === '1'`)
  await clickText('.scene-tab', '画中仙境')
  await clickText('.cam-card', '沿廊横移')
  await clickText('.rec-btn', '录制')
  await sleep(1500)
  await shot('flow-1-recording')
  await waitFor(`document.querySelectorAll('.tl-take').length === 1`, 8000)
  await clickText('.scene-tab', '入画前')
  await clickText('.cam-card', '缓推入画')
  await clickText('.rec-btn', '录制')
  await waitFor(`document.querySelectorAll('.tl-take').length === 2`, 8000)
  await shot('flow-2-two-takes')
  // 把第 2 段（入画前）上移到第 1 位
  await evaluate(`document.querySelectorAll('.tl-take')[1].querySelector('[aria-label="上移"]').click()`)
  const order = await evaluate(`[...document.querySelectorAll('.tl-name')].map(e => e.textContent).join(' | ')`)
  console.log('排序后', order)
  await clickText('.tl-play', '播放全片')
  await sleep(4500)
  await shot('flow-3-playback-take2')
  await waitFor(`!document.querySelector('.cv-play')`, 8000)
  await shot('flow-4-after-playback')
} finally {
  ws.close()
  chrome.kill()
  await sleep(300)
  await rm(profile, { recursive: true, force: true })
}
