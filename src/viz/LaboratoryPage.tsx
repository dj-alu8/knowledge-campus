import { ArrowRight } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { Empty, Loading, useTitle } from '@/app/ui'
import { useUrlState } from '@/app/url'
import { tr } from '@/core/i18n'
import { useStore } from '@/data/store'
import { groupExperiments } from './catalog'
import { loadPlugin, pluginIds } from './registry'
import type { VizPlugin } from './types'
import VisualizationPlayer from './VisualizationPlayer'

/** 互動實驗室：列出所有視覺化外掛，與書中使用同一份程式 */
export default function LaboratoryPage() {
  const { pluginId } = useParams()
  const [plugins, setPlugins] = useState<VizPlugin[]>()
  const { published, collections } = useStore()
  const { params, set } = useUrlState()
  useEffect(() => {
    let alive = true
    void Promise.all(pluginIds.map((id) => loadPlugin(id).catch(() => null))).then((xs) => { if (alive) setPlugins(xs.filter((x) => !!x).sort((a, b) => Number(!!b.panel) - Number(!!a.panel))) })
    return () => { alive = false }
  }, [])
  const name = tr('互動實驗室', 'Laboratory')
  const plugin = plugins?.find((p) => p.id === pluginId)
  useTitle(plugin?.title ?? name)
  const groups = groupExperiments(plugins ?? [], published, collections)
  const only = groups.find((g) => g.id === params.get('c'))
  const labelOf = (g: (typeof groups)[number]) => g.collection?.name ?? tr('其他實驗', 'Other experiments')
  const booksOf = (id: string) => published.filter((b) => b.visualization?.pluginId === id)
  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: name, to: pluginId ? '/laboratory' : undefined }, ...(pluginId ? [{ label: plugin?.title ?? pluginId }] : [])]} />
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        {!pluginId && <><h1 className="text-3xl">{name}</h1><p className="mt-1 text-ink-2">{tr('用自己的資料做實驗。這裡的示範和書中是同一套程式，真的會執行計算。', 'Experiment with your own data. These are the same programs used in the books, and they really run.')}</p></>}
        {!plugins ? <Loading /> : !pluginId ? (
          <>
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={tr('類別', 'Category')}>
              <button type="button" className="btn" aria-pressed={!only} onClick={() => set({ c: undefined })}>{tr('全部', 'All')}<span className="tabular-nums text-ink-3">{plugins.length}</span></button>
              {groups.map((g) => <button key={g.id} type="button" className="btn" aria-pressed={g === only} onClick={() => set({ c: g.id })}>{g.collection && <span aria-hidden>{g.collection.icon}</span>}{labelOf(g)}<span className="tabular-nums text-ink-3">{g.count}</span></button>)}
            </div>
            <div data-testid="experiments">
              {(only ? [only] : groups).map((g) => (
                <section key={g.id} className="mt-9" aria-labelledby={`lab-${g.id}`}>
                  <h2 id={`lab-${g.id}`} className="border-b border-line pb-2 text-2xl">{g.collection && <span aria-hidden className="mr-2">{g.collection.icon}</span>}{labelOf(g)}</h2>
                  {g.shelves.map((s) => (
                    <div key={s.id} className="mt-4 grid gap-2 md:grid-cols-[9rem_1fr] md:gap-5">
                      {s.name ? <h3 className="text-base font-semibold text-ink-2 md:pt-4">{s.name}</h3> : <span className="hidden md:block" />}
                      <ul className="grid gap-3 sm:grid-cols-2">{s.experiments.map((p) => <li key={p.id}><ExperimentCard plugin={p} books={booksOf(p.id).map((b) => b.title)} /></li>)}</ul>
                    </div>
                  ))}
                </section>
              ))}
            </div>
          </>
        ) : !plugin ? <div className="mt-6"><Empty title={tr('找不到這個實驗', 'Experiment not found')}><Link className="btn" to="/laboratory">{tr('回到互動實驗室', 'Back to the laboratory')}</Link></Empty></div> : (
          <>
            <h1 className="mb-5 text-3xl">{plugin.title}</h1>
            <Suspense fallback={<Loading />}><VisualizationPlayer pluginId={plugin.id} /></Suspense>
            {booksOf(plugin.id).length > 0 && <section className="mt-8"><h2 className="text-xl">{tr('使用這個示範的書', 'Books that use this demo')}</h2><ul className="mt-2 flex flex-wrap gap-2">{booksOf(plugin.id).map((b) => <li key={b.id}><Link className="btn h-auto whitespace-normal py-2" to={`/book/${b.slug}`}>{b.title}</Link></li>)}</ul></section>}
          </>
        )}
      </div>
    </>
  )
}

function ExperimentCard({ plugin, books }: { plugin: VizPlugin; books: string[] }) {
  return (
    <Link to={`/laboratory/${plugin.id}`} className="panel flex h-full items-center gap-4 p-4 hover:border-ink-3">
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-bold">{plugin.title}</span>
        <span className="mt-1 block text-sm text-ink-2">{books.length ? tr('出現在：', 'Used in: ') + books.slice(0, 4).join(tr('、', ', ')) : tr('獨立實驗', 'Stand-alone experiment')}</span>
      </span>
      <ArrowRight size={18} aria-hidden className="text-ink-3" />
    </Link>
  )
}
