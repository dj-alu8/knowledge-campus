/** 讀取 content/traffic/signs/*.yaml，供離線腳本共用。 */
import fs from 'node:fs'
import { parse } from 'yaml'

export const CACHE = '.geo-cache/traffic'
export function signRows() {
  const dir = 'content/traffic/signs'
  const out = []
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.yaml')).sort()) {
    const doc = parse(fs.readFileSync(`${dir}/${f}`, 'utf8'))
    for (const c of Array.isArray(doc) ? doc : [doc]) {
      for (const [code, file, semantic, local, opts] of c.signs) {
        out.push({ country: c.country, code: String(code), file: String(file).endsWith('.svg') ? String(file) : `${c.prefix}${file}.svg`, semantic, local: local ?? null, opts: opts ?? {} })
      }
    }
  }
  return out
}
