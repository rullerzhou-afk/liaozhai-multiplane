// 按清单把用到的素材从仓库 assets/ 复制到 workbench/public/assets/。
// public/assets/ 不入库；素材只在 assets/ 保存一份。
import { copyFile, mkdir, readdir, stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoAssets = resolve(here, '../../assets')
const publicAssets = resolve(here, '../public/assets')

const walkFrames = Array.from(
  { length: 14 },
  (_, i) => `motion/zhu-xiaolian-side-walk-v1/cutout-v2/frames/walk-${String(i).padStart(2, '0')}.png`,
)

// 成片分层镜头的纸片：assets/layers/ 下每个镜头一个目录，只同步工作台加载的 WebP（确认存档的 PNG 原图和记录不同步）
async function listLayerFiles(rel) {
  const out = []
  const entries = await readdir(join(repoAssets, rel), { withFileTypes: true }).catch(() => [])
  for (const e of entries) {
    const r = `${rel}/${e.name}`
    if (e.isDirectory()) out.push(...(await listLayerFiles(r)))
    else if (/\.webp$/i.test(e.name)) out.push(r)
  }
  return out
}
// 墙上的片段：assets/studio/clips-v<N>/ 下有什么就同步什么。每镜播哪一版由 src/studio/store.ts 的 clipRevisions 决定；
// 公开仓库只放页面实际播放的那一版，所以这里不逐个列文件，缺了旧版本也不报错。
async function listClipFiles() {
  const dirs = (await readdir(join(repoAssets, 'studio'), { withFileTypes: true }))
    .filter((e) => e.isDirectory() && /^clips-v\d+$/.test(e.name))
  const out = []
  for (const d of dirs) {
    for (const name of await readdir(join(repoAssets, 'studio', d.name))) {
      if (/^shot-\d{2}\.(mp4|webp)$/.test(name)) out.push(`studio/${d.name}/${name}`)
    }
  }
  return out
}

const manifest = [
  'studio/cover-bridge-and-mark-v2.jpg',
  'studio/cloud-left.webp',
  'studio/cloud-right.webp',
  'studio/theme-song.m4a',
  'studio/film-song.mp3',
  'studio/film-v6.mp4',
  'scenes/temple-interior-original-hands-v2.webp',
  'scenes/painted-world-fairyland-wide-final.png',
  ...walkFrames,
  ...(await listClipFiles()),
  ...(await listLayerFiles('layers')),
]

let copied = 0
for (const rel of manifest) {
  const src = join(repoAssets, rel)
  const dst = join(publicAssets, rel)
  const s = await stat(src)
  const d = await stat(dst).catch(() => null)
  if (d && d.size === s.size && d.mtimeMs >= s.mtimeMs) continue
  await mkdir(dirname(dst), { recursive: true })
  await copyFile(src, dst)
  copied++
}
console.log(`sync-assets: ${manifest.length} 个文件，本次复制 ${copied} 个`)
