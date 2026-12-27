import { CloudOff, Download, RefreshCw } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { plural, tr } from '@/core/i18n'
import { useStore } from '@/data/store'
import { applyUpdate, install, isInstalled, usePwa } from '@/pwa/client'
import { readyToReload } from './LanguageButton'
import { toast, toastError } from './ui'

const none = () => () => {}
const useOutbox = () => {
  const { outbox } = useStore()
  return useSyncExternalStore(outbox?.subscribe ?? none, () => outbox?.getState())
}
const update = async () => {
  if (await readyToReload(tr('更新會重新載入頁面', 'Updating reloads the page'), tr('仍要更新', 'Update anyway'))) applyUpdate()
}

/** 頁面上方的狀態列：離線、尚未送出的紀錄、可以更新 */
export function OfflineNotices() {
  const { online, update: ready } = usePwa()
  const box = useOutbox()
  const offline = !online || box?.reachable === false
  if (!offline && !ready) return null
  return (
    <div className="no-print border-b border-line bg-sunken px-4 py-2 text-sm text-ink-2 sm:px-6" role="status" data-testid="offline-notices">
      {offline && <p className="flex flex-wrap items-center gap-2"><CloudOff size={16} aria-hidden />
        {online ? tr('連不上帳號伺服器。', 'Cannot reach the account server.') : tr('目前離線，讀過的內容仍可開啟。', 'You are offline. Anything you have read before still opens.')}
        {!!box?.pending && tr(`${box.pending} 筆紀錄會在連線後補傳。`, ` ${plural(box.pending, 'record')} will be sent when you reconnect.`)}</p>}
      {ready && <p className="flex flex-wrap items-center gap-2"><RefreshCw size={16} aria-hidden />{tr('網站有新版本，已在背景下載完成。', 'A new version of the site has been downloaded.')}<button type="button" className="underline underline-offset-4" onClick={() => void update()}>{tr('立即更新', 'Update now')}</button></p>}
    </div>
  )
}

/** 校園首頁沒有狀態列，因此有新版本時另外提示一次 */
export function UpdateToast() {
  const { update: ready } = usePwa()
  useEffect(() => {
    if (ready) toast(tr('網站有新版本', 'A new version is available'), { action: { label: tr('更新', 'Update'), run: () => void update() } })
  }, [ready])
  return null
}

export function OfflineSection() {
  const { ready, installable } = usePwa()
  const [installed] = useState(isInstalled)
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  return (
    <section className="mt-8" data-testid="offline-section"><h2 className="text-xl">{tr('安裝與離線使用', 'Install and use offline')}</h2>
      <p className="mt-1 text-ink-2">{ready
        ? tr('網站本身已經存到這台裝置。讀過的書、看過的照片與地圖年代會自動保存，離線時可以直接打開；沒有開啟過的內容需要連線。', 'The site itself is saved on this device. Books you have read and the photos and map periods you have viewed are saved too, and open without a connection. Anything you have not opened yet needs one.')
        : tr('目前的連線方式不支援離線使用。需要以 https 網址（或本機的 localhost）開啟網站，第一次載入完成後就會啟用。', 'Offline use is not active here. It needs an https address (or localhost on this computer), and turns on once the first visit has finished loading.')}</p>
      {installed ? <p className="mt-2 text-sm text-ink-3">{tr('你正在使用已安裝的版本。', 'You are using the installed app.')}</p>
        : installable ? <button type="button" className="btn mt-3" onClick={() => void install().catch(toastError)}><Download size={16} aria-hidden />{tr('安裝到這台裝置', 'Install on this device')}</button>
        : ready && <p className="mt-2 text-sm text-ink-3">{ios ? tr('要安裝到主畫面：在 Safari 點「分享」，再選「加入主畫面」。', 'To install: in Safari, tap Share, then Add to Home Screen.') : tr('要安裝：使用瀏覽器選單中的「安裝」或「加到主畫面」。', 'To install: use Install or Add to Home screen in the browser menu.')}</p>}
    </section>
  )
}
