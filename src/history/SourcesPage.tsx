/** 資料來源、授權、處理方式與已知缺口。 */
import { TopBar } from '@/app/Shell'
import { useTitle } from '@/app/ui'
import { tr } from '@/core/i18n'
import { useStore } from '@/data/store'
import { isHistory } from '@/core/schema'

const SOURCES = [
  {
    name: 'Cliopatria v0.2.2 (Seshat: Global History Databank)', license: 'CC BY 4.0', url: 'https://doi.org/10.1038/s41597-025-04516-9', use: tr('歷史政權疆界', 'Historical boundaries'),
    note: tr('西元前 3400 年至 2024 年的政權疆界。我們移除了「關係」類資料、化簡座標、依年代切塊，並補上中文名稱；疆界與年份本身沒有更動。', 'Polity boundaries from 3400 BCE to 2024 CE. We removed relation rows, simplified coordinates, split the data by period and added Chinese names. The boundaries and years are unchanged.'),
  },
  { name: 'Natural Earth', license: tr('公有領域', 'Public domain'), url: 'https://www.naturalearthdata.com/', use: tr('底圖、地形、河流湖泊、現代國界與城市', 'Base map, relief, rivers, lakes, modern borders and cities'), note: tr('現代國界只供定位，預設關閉，不用來代表任何歷史疆界。', 'Modern borders are for orientation only, are off by default, and never stand in for historical ones.') },
  { name: 'Wikidata', license: 'CC0', url: 'https://www.wikidata.org/', use: tr('政權中文名稱；核對年代與座標', 'Chinese names of polities; checking dates and coordinates'), note: tr('每筆條目的開始與結束年以腳本比對，相符者才標示為已核對。', 'Start and end years of each entry are compared by script, and only matches are marked as checked.') },
  { name: 'Wikipedia', license: 'CC BY-SA 4.0', url: 'https://www.wikipedia.org/', use: tr('延伸閱讀連結', 'Further reading links'), note: tr('只提供連結，沒有轉載內文。', 'Linked only; no text is copied.') },
]
const REJECTED = [
  ['historical-basemaps', tr('授權為 GPL-3.0，與本站內容的散布方式不合，而且年份版本較少。', 'Licensed under GPL-3.0, which does not fit how this site is distributed, and it has fewer year versions.')],
  ['OpenHistoricalMap', tr('資料由社群持續編輯，各地完整度差異大，需要線上服務；目前沒有採用。', 'Community-edited with very uneven coverage, and it needs an online service. Not used for now.')],
  ['World Historical Gazetteer', tr('以地名為主，沒有所需的疆界；未來可用來擴充歷史地名。', 'Focused on place names, without the boundaries we need. It could extend historical place names later.')],
]
const GAPS = [
  tr('疆界是年份快照，更新間隔可能是數年到數十年。例如資料集的明朝從 1375 年開始，而明朝建立於 1368 年。', 'Boundaries are snapshots that may change only every few years or decades. The dataset’s Ming begins in 1375, for example, while the dynasty was founded in 1368.'),
  tr('日本戰國時期只有一整塊範圍，沒有各大名的領地，因此戰國的歷史播放以事件呈現。', 'Sengoku Japan is a single block without the lords’ domains, so its playback shows events instead.'),
  tr('台灣在 1626 年以前沒有疆界資料。之後整座島以單一政權上色，實際控制範圍往往小得多，山區與東部長期由原住民族自主。', 'Taiwan has no boundary data before 1626. After that the whole island takes one colour, though actual control was often far smaller and Indigenous peoples long governed the mountains and the east.'),
  tr('古代疆界多為學者推估的影響範圍，不是有界樁的國界。草原帝國、朝貢關係與宗主權尤其難以用一條線表示。', 'Ancient borders are mostly scholarly estimates of influence, not surveyed lines. Steppe empires, tribute relations and suzerainty are especially hard to draw.'),
  tr('撒哈拉以南非洲、大洋洲與美洲的事件和人物仍然很少，反映目前的整理進度，而不是歷史的多寡。', 'Events and people for sub-Saharan Africa, Oceania and the Americas are still few. This reflects the state of our work, not the amount of history.'),
  tr('有爭議的現代領土（例如克什米爾、克里米亞、台灣海峽兩岸）沿用資料集的畫法，不代表本站立場。', 'Disputed modern territories such as Kashmir, Crimea and the two sides of the Taiwan Strait follow the dataset and do not express a position.'),
  tr('資料集沒有涵蓋西元前 3400 年以前。史前時期只顯示考古文化與地點。', 'The dataset does not cover years before 3400 BCE. Prehistory shows only archaeological cultures and sites.'),
]

export default function SourcesPage() {
  useTitle(tr('歷史資料來源', 'History data sources'))
  const { published } = useStore()
  const books = published.filter((b) => isHistory(b.type) && b.origin === 'builtin')
  // 只看 Wikidata 與維基百科；引用的史料與研究已查證，不代表年代核對過
  const checked = books.filter((b) => b.references.some((r) => r.verified && /wikidata\.org|wikipedia\.org/.test(r.url ?? ''))).length
  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('世界歷史博物館', 'World History Museum'), to: '/museum' }, { label: tr('資料來源', 'Sources') }]} />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-3xl">{tr('資料來源與限制', 'Sources and limits')}</h1>
        <p className="mt-2 text-ink-2">{tr(`內建 ${books.length} 筆歷史條目，其中 ${checked} 筆的年代已與 Wikidata 或維基百科核對。條目摘要由本館撰寫，核對範圍是年代與座標，不是逐句審訂。`, `There are ${books.length} built-in history entries; the dates of ${checked} have been checked against Wikidata or Wikipedia. The summaries were written for this library. The check covers dates and coordinates, not every sentence.`)}</p>
        <h2 className="mt-8 text-xl">{tr('使用的資料', 'Data used')}</h2>
        <dl className="mt-3 divide-y divide-line border-y border-line">
          {SOURCES.map((s) => (
            <div key={s.name} className="grid gap-1 py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt><a href={s.url} target="_blank" rel="noreferrer" className="font-semibold text-moss-ink underline">{s.name}</a><span className="block text-sm text-ink-3">{s.license}</span></dt>
              <dd className="text-sm"><p className="font-medium">{s.use}</p><p className="mt-0.5 text-ink-2">{s.note}</p></dd>
            </div>
          ))}
        </dl>
        <h2 className="mt-8 text-xl">{tr('已知的缺口與不確定', 'Known gaps and uncertainty')}</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-2">{GAPS.map((g) => <li key={g}>{g}</li>)}</ul>
        <h2 className="mt-8 text-xl">{tr('評估後沒有採用', 'Considered but not used')}</h2>
        <dl className="mt-3 space-y-3">{REJECTED.map(([n, why]) => <div key={n}><dt className="font-semibold">{n}</dt><dd className="text-sm text-ink-2">{why}</dd></div>)}</dl>
      </div>
    </>
  )
}
