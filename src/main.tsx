import '@fontsource/lxgw-wenkai-tc/700.css'
import './styles.css'
import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { App } from './app/App'
import { createServices } from './data'
import { StoreProvider } from './data/store'

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return <Fatal title="這個畫面發生錯誤" detail={error.message} />
  }
}

function Fatal({ title, detail }: { title: string; detail: string }) {
  return (
    <main className="mx-auto max-w-lg px-6 py-24">
      <h1 className="text-2xl">{title}</h1>
      <p className="mt-3 text-ink-2">你儲存在瀏覽器的資料不受影響。可以重新整理，或先回到校園。</p>
      <pre className="mt-4 overflow-auto rounded-lg bg-sunken p-3 text-sm">{detail}</pre>
      <div className="mt-5 flex gap-2">
        <button type="button" className="btn btn-primary" onClick={() => location.reload()}>重新整理</button>
        <button type="button" className="btn" onClick={() => { location.hash = '#/'; location.reload() }}>回到校園</button>
      </div>
    </main>
  )
}

const root = createRoot(document.getElementById('root')!)
createServices().then(
  (services) =>
    root.render(
      <StrictMode>
        <ErrorBoundary>
          <StoreProvider services={services}>
            <HashRouter><App /></HashRouter>
          </StoreProvider>
        </ErrorBoundary>
      </StrictMode>,
    ),
  (e: unknown) => root.render(<Fatal title="無法開啟本機資料庫" detail={`${String(e)}\n請確認瀏覽器允許此網站使用 IndexedDB。`} />),
)
