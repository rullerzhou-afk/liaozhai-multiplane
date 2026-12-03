import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 相对路径，部署到任意子路径都能用
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { rolldownOptions: { input: ['index.html', 'studio.html'] } },
})
