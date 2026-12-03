// 逐格导出一个成片分层镜头：打开 ?render=<镜头>，一格一格换、一格一格截图，再用 ffmpeg 拼成视频。
// 用法：node scripts/render-film-shot.mjs <页面地址> <镜头 id> <输出目录> [宽 高]
// 需要先起 pnpm dev。只启动本地 Chrome，不加任何代理相关参数。Chrome 路径可用环境变量 CHROME 指定。
import { spawn, spawnSync } from 'node:child_process'
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [base, shotId, outDir, w = '1280', h = '720'] = process.argv.slice(2)
if (!base || !shotId || !outDir) {
  console.error('用法：node scripts/render-film-shot.mjs <页面地址> <镜头 id> <输出目录> [宽 高]')
  process.exit(1)
}
const W = Number(w)
const H = Number(h)
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const port = 9334
const profile = await mkdtemp(join(tmpdir(), 'render-'))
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
    `--window-size=${W},${H}`,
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
async function waitFor(expr, ms = 120000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (await evaluate(expr)) return
    await sleep(150)
  }
  throw new Error(`等待超时：${expr}`)
}

const framesDir = join(outDir, 'frames')
try {
  await mkdir(framesDir, { recursive: true })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: `${base}?render=${shotId}` })
  await waitFor(`document.body.dataset.shotReady === '1' && !!window.__film`)
  const n = await evaluate('window.__film.frames')
  const t0 = Date.now()
  for (let i = 0; i < n; i++) {
    await evaluate(`window.__film.setFrame(${i})`)
    const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 1 } })
    await writeFile(join(framesDir, `f${String(i).padStart(4, '0')}.png`), Buffer.from(data, 'base64'))
    if (i % 24 === 23) console.log(`已导出 ${i + 1} / ${n} 格`)
  }
  console.log(`${n} 格，用时 ${((Date.now() - t0) / 1000).toFixed(1)} 秒`)
} finally {
  ws.close()
  chrome.kill()
  await sleep(300)
  await rm(profile, { recursive: true, force: true })
}
const r = spawnSync(
  'ffmpeg',
  // 整片是 BT.709（tv）。截图是 sRGB 的 PNG，必须按 BT.709 转换并打上标签，否则拼进整片后会偏色。
  [
    '-v', 'error', '-y', '-framerate', '24', '-i', join(framesDir, 'f%04d.png'),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
    '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    join(outDir, 'shot.mp4'),
  ],
  { stdio: 'inherit' },
)
if (r.status !== 0) process.exit(r.status ?? 1)
console.log('写出', join(outDir, 'shot.mp4'))
