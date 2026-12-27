/**
 * 把畫面狀態放在網址的查詢參數，畫面因此可以分享、加入書籤與返回。
 * 兩個容易寫錯的地方都收在這裡：
 * 1. react-router 的 setParams(old) 給的是上次繪製時的值，重繪前連續更新會蓋掉前一次；這裡一律從目前網址重新讀取。
 * 2. 前往新頁時，舊頁在新頁載入完成前仍會掛載，此時改寫網址會把人拉回來；已經離開就不寫入。
 */
import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { currentRoute } from './route'

/** 空字串與 undefined 代表移除該參數；沒有列出的參數不動 */
export type UrlPatch = Record<string, string | undefined>

const split = (route: string): [path: string, query: string] => {
  const i = route.indexOf('?')
  return i < 0 ? [route, ''] : [route.slice(0, i), route.slice(i + 1)]
}
/** 目前網址是否還在這個頁面 */
export const stillAt = (path: string, route = currentRoute()): boolean => split(route)[0] === path

/** 套用後的查詢參數；網址已經不在這個頁面時回傳 null */
export function patchUrl(route: string, path: string, patch: UrlPatch | ((now: URLSearchParams) => UrlPatch)): URLSearchParams | null {
  if (!stillAt(path, route)) return null
  const next = new URLSearchParams(split(route)[1])
  for (const [k, v] of Object.entries(typeof patch === 'function' ? patch(next) : patch)) if (v) next.set(k, v); else next.delete(k)
  return next
}

/** 新的值取決於目前的值時，傳入函式，不要用繪製時的 params 計算 */
export function useUrlState(): { params: URLSearchParams; set(patch: UrlPatch | ((now: URLSearchParams) => UrlPatch)): void } {
  const [params, setParams] = useSearchParams()
  const { pathname } = useLocation()
  const set = useCallback((patch: UrlPatch | ((now: URLSearchParams) => UrlPatch)) => {
    const next = patchUrl(currentRoute(), pathname, patch)
    if (next) setParams(next, { replace: true })
  }, [pathname, setParams])
  return { params, set }
}

/** 前往地圖頁時附上這個狀態，要求地圖移到網址指定的目標；頁面自己改寫網址時不附，使用者正在看的位置才不會跳走 */
export const LOCATE = { locate: true } as const
export const wantsLocate = (state: unknown): boolean => !!(state as { locate?: boolean } | null)?.locate

/** 進入頁面時、以及之後每次帶著 LOCATE 前來時，執行一次 run；回傳的函式讓下一次可以再執行 */
export function useLocate(ready: boolean, run: () => void): () => void {
  const { key, state } = useLocation()
  const done = useRef<string | null>(null)
  useEffect(() => {
    if (!ready || (done.current !== null && (!wantsLocate(state) || done.current === key))) return
    done.current = key
    run()
  })
  return useCallback(() => { done.current = null }, [])
}
