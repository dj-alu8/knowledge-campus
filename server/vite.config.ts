import { defineConfig } from 'vite'

/** 把帳號伺服器與相依套件打包成單一檔案，主機上只需要 Node */
export default defineConfig({
  ssr: { noExternal: true, target: 'node' },
  build: { ssr: 'server/main.ts', outDir: 'dist-server', target: 'node22', emptyOutDir: true, copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'campus.mjs', codeSplitting: false } } },
})
