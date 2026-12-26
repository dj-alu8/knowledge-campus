/**
 * 匯入腳本共用：有禮貌的下載，以及 Wikimedia Commons 的檔案資訊與授權判斷。
 * 使用一般的用戶端名稱，不附帶個人資料；檔案之間的下載間隔由各腳本自己決定，不要調快。
 */
export const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

interface GetOptions {
  /** 用戶端名稱，例如 landmark-import-script/1.0 */
  agent: string
  tries?: number
  /** 第 i 次重試前至少等待的秒數；伺服器要求更久時以伺服器為準 */
  backoff?(i: number): number
  fetch?: typeof globalThis.fetch
  pause?: typeof wait
  log?(message: string): void
}
/** 忙碌（429、5xx）與連線失敗會等待後重試；404 回傳 null；其他錯誤立刻丟出 */
export async function politeGet(url: string, { agent, tries = 6, backoff = (i) => 20 * (i + 1), fetch = globalThis.fetch, pause = wait, log = console.log }: GetOptions): Promise<Response | null> {
  let last = ''
  for (let i = 0; i < tries; i++) {
    let asked = 0
    try {
      const r = await fetch(url, { headers: { 'User-Agent': agent } })
      if (r.ok) return r
      if (r.status === 404) return null
      last = String(r.status)
      if (r.status !== 429 && r.status < 500) break
      asked = Number(r.headers.get('retry-after')) || 0
    } catch (e) {
      last = e instanceof Error ? e.message : String(e)
    }
    if (i === tries - 1) break
    const seconds = Math.max(asked, backoff(i))
    log(`  ${last}，等待 ${seconds} 秒`)
    await pause(seconds * 1000)
  }
  throw new Error(`無法取得 ${url}（${last}）`)
}

/** extmetadata 的欄位是 HTML，只留文字 */
export const plain = (s: unknown): string => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;|&gt;/g, '').replace(/\s+/g, ' ').trim()

/** 公有領域、CC0、CC BY 與 CC BY-SA 一律可用；其他可接受的授權由呼叫端列出開頭文字 */
export function isFree(licence: string, also: readonly string[] = []): boolean {
  const s = licence.toLowerCase()
  return /^(public domain|pd\b|cc0|cc[ -]by([ -]sa)?[ -]\d)/.test(s) || also.some((x) => s.startsWith(x))
}

export interface CommonsFile {
  title: string; url: string; thumb?: string; page: string; size: number; uploader: string
  author: string; credit: string; licence: string; licenceUrl: string | null
}
interface ApiPage { title: string; imageinfo?: { url: string; thumburl?: string; descriptionurl: string; size: number; user: string; extmetadata?: Record<string, { value?: unknown } | undefined> }[] }
interface ApiReply { query?: { pages?: ApiPage[]; normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[] } }

/** 一次最多 25 個檔名（不含 File:）；結果以傳入的檔名為鍵，找不到的不在其中 */
export async function commonsFiles(names: readonly string[], get: (url: string) => Promise<Response | null>, width?: number): Promise<Map<string, CommonsFile>> {
  const q = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'imageinfo', iiprop: 'url|size|user|extmetadata', ...(width ? { iiurlwidth: String(width) } : {}),
    iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Credit|UsageTerms', titles: names.map((f) => `File:${f}`).join('|'),
  })
  const query = ((await (await get(`https://commons.wikimedia.org/w/api.php?${q}`))?.json()) as ApiReply | undefined)?.query ?? {}
  const chain = new Map([...(query.normalized ?? []), ...(query.redirects ?? [])].map((x) => [x.from, x.to]))
  const pages = new Map((query.pages ?? []).map((p) => [p.title, p]))
  const out = new Map<string, CommonsFile>()
  for (const name of names) {
    let title = `File:${name}`
    for (let n = 0; n < 4 && chain.has(title); n++) title = chain.get(title)!
    const info = pages.get(title)?.imageinfo?.[0]
    if (!info) continue
    const e = info.extmetadata ?? {}
    out.set(name, {
      title: title.slice(5), url: info.url, ...(info.thumburl ? { thumb: info.thumburl } : {}), page: info.descriptionurl, size: info.size, uploader: info.user,
      author: plain(e.Artist?.value), credit: plain(e.Credit?.value), licence: plain(e.LicenseShortName?.value) || plain(e.UsageTerms?.value),
      licenceUrl: e.LicenseUrl?.value ? String(e.LicenseUrl.value).replace(/^\/\//, 'https://') : null,
    })
  }
  return out
}
