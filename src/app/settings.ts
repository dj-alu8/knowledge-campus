/** 介面偏好（主題、閱讀設定）存在 localStorage；知識與使用者資料一律存在 IndexedDB。 */
import { useSyncExternalStore } from 'react'
import { language, SETTINGS_KEY as KEY, type Language } from '@/core/i18n'

export interface Settings {
  language: Language
  theme: 'system' | 'light' | 'dark'
  fontSize: number
  readerWidth: 'narrow' | 'normal' | 'wide'
  libraryView: 'shelf' | 'card' | 'table'
}
const DEFAULTS: Settings = { language: 'zh', theme: 'system', fontSize: 17, readerWidth: 'normal', libraryView: 'shelf' }

function read(): Settings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) }
  } catch {
    return DEFAULTS
  }
}

let current = read()
const listeners = new Set<() => void>()
document.documentElement.lang = language === 'en' ? 'en' : 'zh-Hant'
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

/** 重新載入前要完成的工作，例如編輯器寫入草稿 */
const beforeReload = new Set<() => Promise<void>>()
export function onBeforeReload(job: () => Promise<void>) {
  beforeReload.add(job)
  return () => void beforeReload.delete(job)
}
export const runBeforeReload = () => Promise.all([...beforeReload].map((job) => job()))

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useSettings = () => useSyncExternalStore(subscribe, () => current)
export const useIsDark = () => useSyncExternalStore(subscribe, isDark)
