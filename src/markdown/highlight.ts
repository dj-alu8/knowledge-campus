/** Shiki 精簡載入：只打包會用到的語言與 JS regex engine（不需 WASM） */
import type { HighlighterCore } from 'shiki/core'

let instance: Promise<HighlighterCore> | null = null
const ALIAS: Record<string, string> = { 'c++': 'cpp', py: 'python', js: 'javascript', ts: 'typescript', sh: 'bash', shell: 'bash', yml: 'yaml' }

async function create() {
  const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([import('shiki/core'), import('shiki/engine/javascript')])
  return createHighlighterCore({
    engine: createJavaScriptRegexEngine({ forgiving: true }),
    themes: [import('shiki/themes/github-light-high-contrast.mjs'), import('shiki/themes/github-dark.mjs')],
    langs: [
      import('shiki/langs/cpp.mjs'), import('shiki/langs/python.mjs'), import('shiki/langs/javascript.mjs'), import('shiki/langs/typescript.mjs'),
      import('shiki/langs/java.mjs'), import('shiki/langs/go.mjs'), import('shiki/langs/rust.mjs'), import('shiki/langs/json.mjs'),
      import('shiki/langs/bash.mjs'), import('shiki/langs/sql.mjs'), import('shiki/langs/yaml.mjs'), import('shiki/langs/c.mjs'),
    ],
  })
}

/** 不支援的語言回傳 null，由呼叫端顯示純文字 */
export async function highlight(code: string, lang: string): Promise<string | null> {
  const name = ALIAS[lang] ?? lang
  const h = await (instance ??= create().catch((e) => {
    // 離線時載入失敗，下次再試
    instance = null
    throw e
  }))
  if (!h.getLoadedLanguages().includes(name)) return null
  return h.codeToHtml(code, { lang: name, themes: { light: 'github-light-high-contrast', dark: 'github-dark' }, defaultColor: false })
}
