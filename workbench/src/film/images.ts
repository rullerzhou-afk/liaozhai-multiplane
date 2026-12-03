// 逐帧换图的图片加载：先把一组图全部下载并解码好，再交给画片。
// 每张画片只用一张贴图，换帧时换贴图里的图，显存里不会同时存几百张。
import type { FilmLayer } from './types'

/** Textures read by useTexture in the layer renderer. Sequences have their own decoded-image cache. */
export function layerTextureUrl(layer: FilmLayer) {
  if (layer.kind === 'shape') return layer.map
  if (layer.kind === 'plate' || layer.kind === 'cloud') return layer.url
}

const cache = new Map<string, { promise: Promise<void>; images?: HTMLImageElement[]; error?: unknown }>()
const decoded = new Map<string, Promise<HTMLImageElement>>()

function load(url: string) {
  const existing = decoded.get(url)
  if (existing) return existing
  const img = new Image()
  img.decoding = 'async'
  img.src = url
  const ready = img.decode().then(() => img)
  decoded.set(url, ready)
  return ready
}

export function preloadImages(urls: string[]) {
  const key = urls.join('|')
  let entry = cache.get(key)
  if (!entry) {
    const e: { promise: Promise<void>; images?: HTMLImageElement[]; error?: unknown } = {
      promise: Promise.resolve(),
    }
    e.promise = Promise.all(urls.map(load)).then(
      (imgs) => {
        e.images = imgs
      },
      (err) => {
        e.error = err
      },
    )
    cache.set(key, e)
    entry = e
  }
  return entry
}

/** 在 React 里用：没加载完时挂起（配合 Suspense），加载完返回图片数组 */
export function useImages(urls: string[]): HTMLImageElement[] {
  const entry = preloadImages(urls)
  if (entry.error) throw entry.error
  if (!entry.images) throw entry.promise
  return entry.images
}
