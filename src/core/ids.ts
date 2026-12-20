export function slugify(text: string): string {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '')
}

export function randomSuffix(length = 6): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('')
}

/** 使用者建立的內容一律加上 u- 前綴與隨機尾碼，永遠不會和未來新增的內建 ID 相撞 */
export function createUserId(title: string, fallback = 'book'): string {
  return `u-${slugify(title) || fallback}-${randomSuffix()}`
}

export function uniqueId(base: string, taken: Iterable<string>): string {
  const set = new Set(taken)
  if (!set.has(base)) return base
  for (let n = 2; ; n++) if (!set.has(`${base}-${n}`)) return `${base}-${n}`
}
