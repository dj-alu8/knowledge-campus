import { loadContent } from '../build/content-loader.ts'

const { books, collections, en, issues } = loadContent(process.cwd())
const errors = issues.filter((i) => i.severity === 'error')
for (const i of issues) console.log(`${i.severity === 'error' ? '✖ 錯誤' : '⚠ 警告'} [${i.code}] ${i.where}: ${i.message}`)
console.log(`\n${books.length} 本書、${collections.length} 個館藏、${en.translated.length} 本有英文版：${errors.length} 個錯誤、${issues.length - errors.length} 個警告`)
process.exit(errors.length ? 1 : 0)
