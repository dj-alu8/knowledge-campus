// 用法：node scripts/linux/verify-source.mjs <已解壓縮的 Linux 原始碼資料夾…> [--fix]
// 可一次指定多個版本；版本由各資料夾的 Makefile 判斷，書籍依連結中的版本對照。
// 逐一檢查 linux-* 書籍：連結指到的那一行確實有連結文字，摘錄的每一行都依序出現在原始碼中。
// --fix 只會修正連結的行號，並列出需要人工檢查的項目。升級版本的步驟見 CONTENT_GUIDE.md「Linux 核心原始碼」。
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const fix = args.includes('--fix')
const trees = new Map()
for (const dir of args.filter((a) => a !== '--fix')) {
  const makefile = path.join(dir, 'Makefile')
  const text = fs.existsSync(makefile) ? fs.readFileSync(makefile, 'utf8') : ''
  const [major, minor] = ['VERSION', 'PATCHLEVEL'].map((k) => new RegExp(`^${k} = (\\d+)`, 'm').exec(text)?.[1])
  if (!major || !minor) {
    console.error(`${dir} 不是 Linux 原始碼資料夾（找不到 Makefile 中的版本）`)
    process.exit(2)
  }
  trees.set(`v${major}.${minor}`, dir)
}
if (!trees.size) {
  console.error('請指定至少一個 Linux 原始碼資料夾')
  process.exit(2)
}
const cache = new Map()
const missing = new Set()
const source = (version, file) => {
  const key = `${version}/${file}`
  if (!cache.has(key)) {
    if (!trees.has(version)) missing.add(version)
    const at = path.join(trees.get(version) ?? '', trees.has(version) ? file : key)
    cache.set(key, fs.existsSync(at) ? (fs.statSync(at).isFile() ? fs.readFileSync(at, 'utf8').split('\n') : []) : null)
  }
  return cache.get(key)
}
const squeeze = (line) => line.replace(/\s+/g, ' ').trim()
const problems = []
let links = 0, excerpts = 0, moved = 0

/** 摘錄必須從標示的行之後依序出現；省略處以「…」標示，其餘每一行都要相鄰（空行除外） */
function matches(lines, start, body) {
  const wanted = body.map(squeeze).filter(Boolean)
  let at = start - 1, gap = true
  for (const line of wanted) {
    if (/^(\/\* )?…( \*\/)?$/.test(line)) { gap = true; continue }
    while (at < lines.length && squeeze(lines[at]) !== line) {
      if (!gap && squeeze(lines[at])) return line
      at++
    }
    if (at >= lines.length) return line
    at++
    gap = false
  }
  return null
}

const root = 'content/books'
for (const id of fs.readdirSync(root).filter((x) => x.startsWith('linux-')).sort()) for (const name of ['book.md', 'book.en.md']) {
  const file = `${root}/${id}/${name}`
  const text = fs.readFileSync(file, 'utf8')
  const next = text.replace(/\[`([^`]+)`\]\(https:\/\/elixir\.bootlin\.com\/linux\/([^/]+)\/source\/([^)#]+?)(?:#L(\d+))?\)/g, (all, label, version, target, line) => {
    links++
    const lines = source(version, target)
    if (!trees.has(version)) return all
    if (!lines) { problems.push(`${file}：沒有檔案 ${target}`); return all }
    if (!line || lines[line - 1]?.includes(label)) return all
    const found = lines.flatMap((l, i) => (l.includes(label) ? [i + 1] : []))
    if (fix && found.length) {
      moved++
      const near = found.reduce((a, b) => (Math.abs(b - line) < Math.abs(a - line) ? b : a))
      problems.push(`${file}：${label} 移到 ${target}:${near}，請確認是定義所在`)
      return `[\`${label}\`](https://elixir.bootlin.com/linux/${version}/source/${target}#L${near})`
    }
    problems.push(`${file}：${target}:${line} 沒有「${label}」`)
    return all
  })
  if (next !== text) fs.writeFileSync(file, next)
  for (const [, target, line, version, body] of text.replace(/\r\n/g, '\n').matchAll(/^```c\n\/\* (\S+):(\d+) · Linux (\S+) · .*\n([\s\S]*?)^```/gm)) {
    excerpts++
    const lines = source(version, target)
    if (!trees.has(version)) continue
    const wrong = lines ? matches(lines, Number(line), body.split('\n')) : '沒有檔案'
    if (wrong !== null) problems.push(`${file}：摘錄 ${target}:${line} 不符：${wrong}`)
  }
}
for (const version of missing) problems.push(`沒有提供 ${version} 的原始碼，使用這個版本的書籍尚未檢查`)
problems.forEach((p) => console.log(p))
console.log(`檢查 ${links} 個連結、${excerpts} 段摘錄：${problems.length} 個問題${moved ? `，已調整 ${moved} 個行號` : ''}`)
process.exit(problems.length ? 1 : 0)
