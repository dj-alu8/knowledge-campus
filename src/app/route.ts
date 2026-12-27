/**
 * 路由模式，建置時由環境變數 CAMPUS_ROUTER 決定（build/site.ts）：
 *   hash（預設）：/#/book/x，任何靜態主機、任何子路徑都能用，例如 GitHub Pages。
 *   history：/book/x，需要伺服器把不存在的路徑交給 index.html，網站放在網域根目錄。
 * 其他程式不直接讀 location.hash 或 pathname，一律經過這裡。
 */
export const historyMode: boolean = __HISTORY_ROUTER__

type Place = Pick<Location, 'pathname' | 'search' | 'hash'>

/** 目前的頁面與查詢參數，例如 /atlas?c=JPN */
export const currentRoute = (l: Place = window.location, history = historyMode): string => (history ? l.pathname + l.search : l.hash.replace(/^#/, '')) || '/'

/** 頁面在這個網站的網址，to 以 / 開頭 */
export const hrefOf = (to: string, history = historyMode): string => (history ? to : `#${to}`)

/** 以重新載入的方式前往一個頁面，畫面已經壞掉時使用 */
export function reopenAt(to: string): void {
  if (historyMode) return location.assign(to)
  location.hash = to
  location.reload()
}

/** 改用 history 之後，以前分享與加入書籤的 /#/book/x 仍然有效；不是舊網址時回傳 null */
export const fromHashUrl = (l: Place): string | null => (/^#\/(?![/\\])/.test(l.hash) ? l.hash.slice(1) : null)

/** 啟動路由之前呼叫一次 */
export function adoptHashUrls(): void {
  if (!historyMode) return
  const to = fromHashUrl(location)
  if (to) window.history.replaceState(null, '', to)
  addEventListener('hashchange', () => { const next = fromHashUrl(location); if (next) location.replace(next) })
}

/**
 * 分享內建書籍用的網址。建置時每本書都有一個帶預覽資訊的入口頁（build/vite-plugin-share.ts），
 * hash 模式的入口頁會再轉到 /#/book/x。開發模式沒有入口頁，直接用路由網址。
 */
export const shareUrl = (slug: string): string => new URL(import.meta.env.DEV ? hrefOf(`/book/${slug}`) : `${import.meta.env.BASE_URL}book/${slug}`, location.href).href
