import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'
import { accountApi } from './build/vite-plugin-accounts.ts'
import { knowledgeContent } from './build/vite-plugin-content.ts'

export default defineConfig({
  // 相對路徑 + HashRouter：可直接部署在 GitHub Pages 的任何子路徑
  base: './',
  plugins: [knowledgeContent(), accountApi(), react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // 最大的區塊是各語言的內容摘要（約 1,500 筆，壓縮後約 290 kB），只載入目前語言的那一份
  build: { target: 'es2022', chunkSizeWarningLimit: 2400 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/unit/setup.ts'],
  },
})
