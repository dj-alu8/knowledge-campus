/** 取出條目原始碼的第一個資訊框，去掉註解與註腳；沒有時是空字串 */
export function infobox(source: string): string {
  const s = source.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '')
  const from = s.search(/\{\{\s*infobox/i)
  if (from < 0) return ''
  let depth = 0
  for (let i = from; i < s.length - 1; i++) {
    const two = s.slice(i, i + 2)
    if (two === '{{') { depth++; i++ } else if (two === '}}') { depth--; i++; if (!depth) return s.slice(from, i + 1) }
  }
  return ''
}
