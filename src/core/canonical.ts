/** 與鍵的順序無關的序列化：用來判斷兩份資料的內容是否相同。undefined 的欄位視為不存在 */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v) ?? ''
}

/** 內容指紋（cyrb53）。只用來偵測變動，不作安全用途；不用 crypto.subtle，因為區域網路的 http 網頁沒有它 */
export function fingerprint(value: unknown): string {
  const s = canonical(value)
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return `${s.length.toString(36)}-${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`
}
