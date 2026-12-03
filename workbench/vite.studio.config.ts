import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 开场和编辑器 demo 页（studio.html）单独起的开发服务器。
// 依赖缓存放在另一个目录，和工作台的开发服务器同时开着也不互相干扰。
export default defineConfig({
  base: './',
  plugins: [react()],
  cacheDir: 'node_modules/.vite-studio',
})
