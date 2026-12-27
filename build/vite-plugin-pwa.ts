/** 產生離線用的 sw.js：列出這次建置的所有檔案，並決定哪些屬於外殼。規則見 src/pwa/worker.ts。 */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { build as bundle, normalizePath, type Plugin } from 'vite'
import type { Build } from '../src/pwa/worker.ts'

const sha = (x: string | Uint8Array, n = 10) => createHash('sha256').update(x).digest('hex').slice(0, n)

export interface OutputChunk { type: 'chunk'; fileName: string; isEntry: boolean; facadeModuleId: string | null; moduleIds: string[]; imports: string[]; dynamicImports: string[]; css: string[] }
export interface OutputAsset { type: 'asset'; fileName: string; source: string | Uint8Array; origin: string }
export type Output = OutputChunk | OutputAsset

/** 舊格式的字型只給不支援 woff2 的瀏覽器，那些瀏覽器也不支援 Service Worker */
const SKIP = /\.(woff|ttf|map)$|^sw\.js$/

/**
 * 外殼＝入口、每個頁面，以及它們靜態引用的檔案；內容（各語言的書目與書籍）用到才存。
 * publicFiles：不經打包、檔名固定的檔案
 */
export function describeBuild(output: Output[], publicFiles: { path: string; source: Uint8Array }[], root: string, history = false): Build {
  // 代碼以專案內的相對路徑計算，不同電腦建置的結果一致，也不會把路徑寫進網站
  const origin = (id: string) => normalizePath(id).replace(`${normalizePath(root)}/`, '').replace(/\0/g, '')
  const chunks = new Map(output.flatMap((o) => (o.type === 'chunk' ? [[o.fileName, o] as const] : [])))
  const isContent = (c: OutputChunk) => !!c.facadeModuleId?.includes('virtual:kc/')
  const closure = (start: string[]) => {
    const all = new Set(start)
    for (const f of all) { const c = chunks.get(f); c?.imports.forEach((i) => all.add(i)); c?.css.forEach((i) => all.add(i)) }
    return all
  }
  const entries = [...chunks.values()].filter((c) => c.isEntry)
  const pages = entries.flatMap((c) => c.dynamicImports).filter((f) => { const c = chunks.get(f); return c && !isContent(c) && /\/src\/[^/]+\/\w+Page\.tsx$/.test(normalizePath(c.facadeModuleId ?? '')) })
  const files: Record<string, string> = {}, taken = new Map<string, number>()
  for (const o of output) {
    if (SKIP.test(o.fileName)) continue
    if (!o.fileName.startsWith('assets/')) { if (o.type === 'asset') files[o.fileName] = `#${sha(o.source)}`; continue }
    const from = o.type === 'chunk' ? (o.facadeModuleId ? [o.facadeModuleId] : [...o.moduleIds].sort()).map(origin).join('|') : o.origin
    const key = sha(from, 8), n = taken.get(key) ?? 0
    taken.set(key, n + 1)
    files[o.fileName] = n ? `${key}-${n}` : key
  }
  for (const f of publicFiles) files[f.path] = `#${sha(f.source)}`
  // Worker 的程式檔不會出現在靜態引用裡，也沒有來源資訊，只能由檔名（src 裡的 *-worker.ts）認出
  const workers = output.flatMap((o) => (/^assets\/[\w-]+-worker-[^/]+\.js$/.test(o.fileName) ? [o.fileName] : []))
  const shell = [...closure([...entries.map((c) => c.fileName), ...pages]), ...workers, 'index.html', 'manifest.json', 'favicon.svg'].filter((f) => files[f]).sort()
  const inShell = new Set(shell)
  const deps = Object.fromEntries([...chunks.values()].filter((c) => !inShell.has(c.fileName)).flatMap((c) => {
    const need = [...c.imports, ...c.css].filter((f) => files[f] && !inShell.has(f))
    return need.length ? [[c.fileName, need]] : []
  }))
  return { version: sha(JSON.stringify([shell, files, deps, history])), shell, files, deps, history }
}

export function offline(history: boolean): Plugin {
  let root = '', publicDir = ''
  return {
    name: 'knowledge-campus-offline',
    apply: 'build',
    configResolved(config) {
      root = config.root
      publicDir = config.publicDir
    },
    generateBundle: {
      // 等 index.html 產生之後
      order: 'post',
      async handler(_options, files) {
        const output = Object.values(files).map((o): Output => {
          if (o.type === 'asset') return { type: 'asset', fileName: o.fileName, source: o.source, origin: o.originalFileNames[0] ?? o.names[0] ?? o.fileName }
          const css = (o as { viteMetadata?: { importedCss?: Set<string>; importedAssets?: Set<string> } }).viteMetadata?.importedCss ?? []
          return { type: 'chunk', fileName: o.fileName, isEntry: o.isEntry, facadeModuleId: o.facadeModuleId, moduleIds: o.moduleIds, imports: o.imports, dynamicImports: o.dynamicImports, css: [...css] }
        })
        const fixed = readdirSync(publicDir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
          .map((f) => join(f.parentPath, f.name)).sort().map((f) => ({ path: normalizePath(relative(publicDir, f)), source: readFileSync(f) }))
        const info = describeBuild(output, fixed, root, history)
        const r = await bundle({
          configFile: false, root, logLevel: 'warn', publicDir: false, define: { __BUILD__: JSON.stringify(info) },
          build: { write: false, target: 'es2022', lib: { entry: join(root, 'src/pwa/sw.ts'), formats: ['iife'], name: 'kc', fileName: () => 'sw.js' } },
        })
        const [worker] = (Array.isArray(r) ? r : [r]).flatMap((x) => ('output' in x ? x.output : []))
        if (worker?.type !== 'chunk') this.error('無法產生 sw.js')
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker.code })
      },
    },
  }
}
