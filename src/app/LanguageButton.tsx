import { language, tr } from '@/core/i18n'
import { runBeforeReload, updateSettings } from './settings'
import { preloadLanguage } from '@/data/builtin'
import { explainLoadError } from '@/pwa/client'
import { confirmDialog, toastError } from './ui'

/** 重新載入頁面前：先存好編輯器的草稿，並確認沒有尚未儲存的文字。回傳 false 表示使用者取消。 */
export async function readyToReload(title: string, action: string) {
  await runBeforeReload()
  return !document.querySelector('[data-unsaved="true"]') || confirmDialog({
    title,
    body: tr('這個畫面上有尚未儲存的文字，繼續的話會遺失。', 'Some text on this screen has not been saved and would be lost.'),
    action, danger: true,
  })
}

async function switchLanguage() {
  if (!(await readyToReload(tr('切換語言會重新載入頁面', 'Switching language reloads the page'), tr('仍要切換', 'Switch anyway')))) return
  const to = language === 'en' ? 'zh' : 'en'
  try {
    await preloadLanguage(to)
  } catch (e) {
    return toastError(explainLoadError(e))
  }
  updateSettings({ language: to })
  location.reload()
}

export function LanguageButton({ className = '' }: { className?: string }) {
  const label = language === 'en' ? '切換為中文' : 'Switch to English'
  return (
    <button type="button" lang={language === 'en' ? 'zh-Hant' : 'en'} className={`btn btn-ghost btn-icon text-sm font-semibold ${className}`} onClick={() => void switchLanguage()} aria-label={label} title={label}>
      {language === 'en' ? '中' : 'EN'}
    </button>
  )
}
