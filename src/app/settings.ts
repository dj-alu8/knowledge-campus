/** 介面偏好（主題、閱讀設定）存在 localStorage；知識與使用者資料一律存在 IndexedDB。 */
import { useSyncExternalStore } from 'react'

export interface Settings {
  theme: 'system' | 'light' | 'dark'
  fontSize: number
  readerWidth: 'narrow' | 'normal' | 'wide'
  libraryView: 'shelf' | 'card' | 'table'
}
const KEY = 'kc-settings'
const DEFAULTS: Settings = { theme: 'system', fontSize: 17, readerWidth: 'normal', libraryView: 'shelf' }

function read(): Settings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) }
  } catch {
    return DEFAULTS
  }
}

let current = read()
const listeners = new Set<() => void>()
const prefersDark = matchMedia('(prefers-color-scheme: dark)')

export const isDark = () => current.theme === 'dark' || (current.theme === 'system' && prefersDark.matches)

function apply() {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light'
  listeners.forEach((l) => l())
}
prefersDark.addEventListener('change', apply)
apply()

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch { /* 隱私模式下仍可使用，只是不會記住 */ }
  apply()
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useSettings = () => useSyncExternalStore(subscribe, () => current)
export const useIsDark = () => useSyncExternalStore(subscribe, isDark)
