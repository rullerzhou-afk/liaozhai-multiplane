// 截一张成片拆解界面的图，检查拆解视图的视角和布局。
// 用法：node scripts/shoot-film-ui.mjs <页面地址> <输出 png> [格号]
// 需要先起 pnpm dev。只启动本地 Chrome，不加任何代理相关参数。
import { spawn } from 'node:child_process'
import { writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const [base, out, frame = '0'] = process.argv.slice(2)
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const port = 9339
const profile = await mkdtemp(join(tmpdir(), 'shoot-'))
const chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1440,1100', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let target
for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page') } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
let seq = 0
const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })) })
const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value
try {
  await send('Page.enable'); await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: base })
  for (let i = 0; i < 400; i++) { if (await evaluate(`document.body.dataset.shotReady === '1' && document.body.dataset.breakdownReady === '1'`)) break; await sleep(150) }
  if (frame !== '0') {
    await evaluate(`(() => { const r = document.querySelector('.film-transport input[type=range]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(r, '${frame}'); r.dispatchEvent(new Event('input', { bubbles: true })) })()`)
  }
  await sleep(1200)
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  await writeFile(out, Buffer.from(data, 'base64'))
  console.log('写出', out)
} finally { ws.close(); chrome.kill(); await sleep(300); await rm(profile, { recursive: true, force: true }) }
