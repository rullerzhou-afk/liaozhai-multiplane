// 按清单把用到的素材从仓库 assets/ 复制到 workbench/public/assets/。
// public/assets/ 不入库；素材只在 assets/ 保存一份。
import { copyFile, mkdir, stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoAssets = resolve(here, '../../assets')
const publicAssets = resolve(here, '../public/assets')

const walkFrames = Array.from(
  { length: 14 },
  (_, i) => `motion/zhu-xiaolian-side-walk-v1/cutout-v2/frames/walk-${String(i).padStart(2, '0')}.png`,
)

const manifest = [
  'scenes/temple-interior-bgplate-no-scholar-v1-draft.png',
  'scenes/painted-world-fairyland-wide-final.png',
  ...walkFrames,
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
