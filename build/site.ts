/** 建置時的網站設定，由環境變數提供。網址不寫進 repo。 */
export interface Site {
  /** 使用 History API；否則為 HashRouter */
  history: boolean
  /** 網站對外的網址，以 / 結尾；分享預覽的圖片與網址必須是完整網址 */
  url: string | null
  /** history 模式的頁面路徑有好幾層，檔案必須以絕對路徑引用；hash 模式用相對路徑，可放在任何子路徑 */
  base: '/' | './'
}

export function readSite(env: Record<string, string | undefined> = process.env): Site {
  const router = env.CAMPUS_ROUTER || 'hash'
  if (router !== 'hash' && router !== 'history') throw new Error(`CAMPUS_ROUTER 只能是 hash 或 history，目前是「${router}」`)
  const history = router === 'history'
  let url: string | null = null
  if (env.CAMPUS_SITE_URL) {
    const u = URL.canParse(env.CAMPUS_SITE_URL) ? new URL(env.CAMPUS_SITE_URL) : null
    if (!u || !/^https?:$/.test(u.protocol) || u.search || u.hash) throw new Error('CAMPUS_SITE_URL 必須是完整網址，例如 https://example.com/')
    url = u.href.replace(/\/*$/, '/')
    if (history && new URL(url).pathname !== '/') throw new Error('CAMPUS_ROUTER=history 時，網站必須放在網域根目錄')
  }
  return { history, url, base: history ? '/' : './' }
}
