/** 把一本書的圖片與互動示範存到這台裝置，離線時才能完整閱讀；還沒捲到或展開的部分也包含在內。 */
import { assets } from 'virtual:kc/assets'
import { assetUrl } from '@/atlas/figures'
import type { KnowledgeBook } from '@/core/schema'
import { keepOffline } from '@/pwa/client'

/** 書中用到的專案內檔案：景點照片、交通標誌、書籍附圖 */
export function bookFiles(book: Pick<KnowledgeBook, 'id' | 'metadata'>): string[] {
  const { photo, image, flag } = (book.metadata ?? {}) as { photo?: { src?: string }; image?: unknown; flag?: unknown }
  return [
    ...(photo?.src ? [`${import.meta.env.BASE_URL}${photo.src}`] : []),
    ...[image, flag].filter((x): x is string => typeof x === 'string').map(assetUrl).filter((x) => !/^(data|https?):/.test(x)),
    ...assets.filter((a) => a.bookId === book.id).map((a) => a.url),
  ]
}

export function keepBook(book: KnowledgeBook): Promise<void> {
  const text = book.chapters.map((c) => c.content).join('\n')
  return keepOffline(bookFiles(book), async () => {
    const jobs: Promise<unknown>[] = []
    if (/^```\w/m.test(text)) jobs.push(import('@/markdown/highlight').then((m) => m.highlight('', 'python')))
    const diagrams = [...text.matchAll(/^```mermaid\s*\n([^]*?)^```/gm)].map((m) => m[1])
    if (diagrams.length) jobs.push(import('@/markdown/diagrams').then((m) => m.prepareMermaid(diagrams)))
    if (/^```map-figure/m.test(text)) jobs.push(import('@/markdown/MapFigures').then((m) => m.loadAtlas()))
    if (book.visualization) {
      const { pluginId } = book.visualization
      jobs.push(import('@/viz/VisualizationPlayer'), import('@/viz/registry').then(async (m) => (await m.loadPlugin(pluginId))?.panel?.()))
    }
    await Promise.allSettled(jobs)
  })
}
