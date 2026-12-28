/**
 * 頁面這一側的離線支援：註冊 Service Worker、把已載入的檔案交給它保存、處理新版本與安裝。
 * 開發模式與不支援的環境（例如以 http 連到區域網路）不註冊，網站照常使用。
 */
import { useSyncExternalStore } from 'react'
import { tr } from '@/core/i18n'
import type { WorkerMessage } from './worker'

interface InstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
interface PwaState {
  online: boolean
  /** Service Worker 已經接手，讀過的內容可以離線開啟 */
  ready: boolean
  /** 新版本已下載完成，等待套用 */
  update: boolean
  /** 瀏覽器允許由網頁提出安裝 */
  installable: boolean
}

/** 網站的根目錄；history 模式下頁面路徑可能有好幾層 */
const SITE = new URL(import.meta.env.BASE_URL, document.baseURI)

let state: PwaState = { online: navigator.onLine, ready: false, update: false, installable: false }
const listeners = new Set<() => void>()
const set = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const usePwa = () => useSyncExternalStore(subscribe, () => state)
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches

let waiting: ServiceWorker | null = null
let applying = false
let prompt: InstallPrompt | null = null
let start: () => void
/** 開始離線保存之後才完成；不支援時永遠不會完成 */
const controlled = new Promise<void>((resolve) => { start = resolve })

const send = (worker: ServiceWorker | null | undefined, message: WorkerMessage) => worker?.postMessage(message)

/** 保存這些檔案供離線使用；不屬於網站的網址會被忽略。load 用來順便載入以後才需要的程式 */
export async function keepOffline(urls: string[], load?: () => Promise<unknown>) {
  await controlled
  send(navigator.serviceWorker.controller, { type: 'keep', urls: urls.map((u) => new URL(u, document.baseURI).href) })
  await load?.().catch(() => undefined)
}

/** 套用已下載的新版本並重新載入；呼叫前先確認沒有未儲存的內容 */
export function applyUpdate() {
  if (!waiting) return location.reload()
  applying = true
  send(waiting, { type: 'activate' })
}

export async function install() {
  const p = prompt
  if (!p) return
  // 每個提示只能使用一次
  prompt = null
  set({ installable: false })
  await p.prompt()
  if ((await p.userChoice).outcome === 'accepted') void navigator.storage?.persist?.()
}

function watch(reg: ServiceWorkerRegistration) {
  const check = () => {
    // 第一次安裝時沒有舊版本，不算更新
    waiting = navigator.serviceWorker.controller ? reg.waiting : null
    if (!!waiting !== state.update) set({ update: !!waiting })
  }
  check()
  reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', check))
  // 安裝成應用程式後可能好幾天不重新載入
  const poll = () => { if (document.visibilityState === 'visible' && navigator.onLine) void reg.update().catch(() => undefined) }
  setInterval(poll, 3_600_000)
  // 舊版網頁要的檔案已不在伺服器上：立即檢查新版本
  addEventListener('vite:preloadError', poll)
}

/** onReplaced：其他分頁套用了新版本，這一頁還是舊的 */
export function startPwa(onReplaced: () => void) {
  addEventListener('online', () => set({ online: true }))
  addEventListener('offline', () => set({ online: false }))
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    prompt = e as InstallPrompt
    set({ installable: true })
  })
  addEventListener('appinstalled', () => set({ installable: false }))
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  const sw = navigator.serviceWorker
  performance.setResourceTimingBufferSize(1000)
  /**
   * 第一次造訪時，畫面用到的檔案在 Service Worker 接手前就開始載入，沒有經過它，補交給它保存。
   * 檔案下載完才會有紀錄，接手的當下可能還有檔案在下載，所以要持續觀察，不能只讀取一次。
   */
  const keepLoaded = () => {
    const since = performance.now()
    new PerformanceObserver((list) => {
      const urls = list.getEntries().filter((r) => r.startTime <= since && r.name.startsWith(SITE.href)).map((r) => r.name)
      if (urls.length) send(sw.controller, { type: 'keep', urls })
    }).observe({ type: 'resource', buffered: true })
  }
  let had = !!sw.controller
  const begin = () => {
    set({ ready: true })
    keepLoaded()
    start()
  }
  sw.addEventListener('controllerchange', () => {
    if (applying) return location.reload()
    if (had) return onReplaced()
    had = true
    begin()
  })
  if (sw.controller) begin()
  // 等畫面完成後再註冊，不和第一次載入搶頻寬
  const register = () => sw.register(new URL('sw.js', SITE), { updateViaCache: 'none' })
    // 封鎖 Service Worker 的瀏覽器設定可能回傳空值
    .then((reg: ServiceWorkerRegistration | undefined) => reg && watch(reg), (e: unknown) => console.warn('[pwa]', e))
  if (document.readyState === 'complete') void register()
  else addEventListener('load', () => void register(), { once: true })
}

/** 程式或內容檔下載失敗時，說明原因；其他錯誤原樣丟出 */
export function explainLoadError(e: unknown): Error {
  if (!navigator.onLine) return new Error(tr('目前離線，而這項內容還沒有存到這台裝置。連線後開啟一次，之後離線也能使用。', 'You are offline and this has not been saved on this device yet. Open it once while online and it will work offline from then on.'))
  if (e instanceof Error && /dynamically imported module|importing a module script/i.test(e.message)) return new Error(tr('這項內容下載失敗。網路可能不穩，或網站剛剛更新；請稍後重新整理。', 'This could not be downloaded. The connection may be unstable, or the site may have just been updated. Try reloading in a moment.'))
  return e instanceof Error ? e : new Error(String(e))
}
