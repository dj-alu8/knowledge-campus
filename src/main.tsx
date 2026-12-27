import { tr } from '@/core/i18n'
import '@fontsource/lxgw-wenkai-tc/700.css'
import './styles.css'
import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router'
import { App } from './app/App'
import { adoptHashUrls, historyMode, reopenAt } from './app/route'
import { createServices } from './data'
import { StoreProvider } from './data/store'
import { toast } from './app/ui'
import { explainLoadError, startPwa } from './pwa/client'

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return <Fatal title={tr('這個畫面發生錯誤', 'Something went wrong on this screen')} detail={error.message} />
  }
}

function Fatal({ title, detail }: { title: string; detail: string }) {
  return (
    <main className="mx-auto max-w-lg px-6 py-24">
      <h1 className="text-2xl">{title}</h1>
      <p className="mt-3 text-ink-2">{tr('你儲存在瀏覽器的資料不受影響。可以重新整理，或先回到校園。', 'The data saved in your browser is not affected. Reload the page, or go back to the campus first.')}</p>
      <pre className="mt-4 overflow-auto rounded-lg bg-sunken p-3 text-sm">{detail}</pre>
      <div className="mt-5 flex gap-2">
        <button type="button" className="btn btn-primary" onClick={() => location.reload()}>{tr('重新整理', 'Reload')}</button>
        <button type="button" className="btn" onClick={() => { reopenAt('/') }}>{tr('回到校園', 'Back to campus')}</button>
      </div>
    </main>
  )
}

startPwa(() => toast(tr('網站已在另一個分頁更新，請重新整理這一頁', 'The site was updated in another tab. Reload this page'), { action: { label: tr('重新整理', 'Reload'), run: () => location.reload() } }))

adoptHashUrls()
const Router = historyMode ? BrowserRouter : HashRouter

const root = createRoot(document.getElementById('root')!)
createServices().then(
  (services) =>
    root.render(
      <StrictMode>
        <ErrorBoundary>
          <StoreProvider services={services}>
            <Router><App /></Router>
          </StoreProvider>
        </ErrorBoundary>
      </StrictMode>,
    ),
  (e: unknown) => root.render(!navigator.onLine ? <Fatal title={tr('離線時無法開啟', 'Cannot open while offline')} detail={explainLoadError(e).message} /> : <Fatal title={tr('無法開啟本機資料庫', 'Could not open the local database')} detail={tr(`${String(e)}\n請確認瀏覽器允許此網站使用 IndexedDB。`, `${String(e)}\nPlease check that the browser allows this site to use IndexedDB.`)} />),
)
