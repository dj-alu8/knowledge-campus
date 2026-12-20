import { ArrowRight, Dna, Shuffle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { TopBar } from '@/app/Shell'
import { Empty, useTitle } from '@/app/ui'
import { plural, subtitle, tr } from '@/core/i18n'
import { EVIDENCE_LABELS } from '@/core/labels'
import { BookCover } from '@/covers/BookCover'
import { useStore } from '@/data/store'
import { CatFigure } from './CatFigure'
import { CAT_COLLECTION, catBooks, dailyBook, factsOf, pickFact, type Fact } from './facts'
import { MASCOTS, type Mascot } from './mascots'

/** 給第一次來的人的一條路；只列出館藏裡真的有的書 */
const PATH = ['cat-genetics-basics', 'chromosomes-genes-alleles', 'dominance-epistasis', 'x-linked-inheritance', 'orange-coat-genetics', 'x-inactivation', 'calico-tortoiseshell']

export default function AcademyPage() {
  useTitle(tr('貓咪學院', 'Cat Academy'))
  const { published, collections, bookById, progressOf } = useStore()
  const collection = collections.find((c) => c.id === CAT_COLLECTION)
  const books = useMemo(() => catBooks(published), [published])
  const facts = useMemo(() => factsOf(published), [published])
  const daily = useMemo(() => dailyBook(published, new Date()), [published])
  const [fact, setFact] = useState(() => pickFact(facts))
  const path = PATH.flatMap((id) => bookById.get(id) ?? [])
  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('貓咪學院', 'Cat Academy') }]} />
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <header className="grid items-end gap-6 md:grid-cols-[1.1fr_1fr]">
          <div className="pb-2">
            <h1 className="text-4xl">{tr('貓咪學院', 'Cat Academy')}</h1>
            <p className="mt-2 max-w-prose text-lg text-ink-2">{tr('從一根鬍鬚到一條染色體。每本書都從 30 秒的重點開始，想多深入由你決定。', 'From a single whisker to a chromosome. Every book starts with a 30-second summary, and you decide how deep to go.')}</p>
            <div className="mt-5 flex flex-wrap gap-2"><Link to={`/library/${CAT_COLLECTION}`} className="btn btn-primary">{tr(`瀏覽 ${books.length} 本貓咪之書`, `Browse ${plural(books.length, 'cat book')}`)}<ArrowRight size={16} aria-hidden /></Link><Link to="/laboratory/cat-genetics" className="btn"><Dna size={16} aria-hidden />{tr('遺傳模擬器', 'Genetics simulator')}</Link></div>
          </div>
          <Guides facts={facts} />
        </header>

        {daily && (
          <div className="mt-10 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <Link to={`/book/${daily.slug}`} data-testid="daily" className="flex items-center gap-5 rounded-2xl bg-moss-soft p-5 hover:shadow-lift sm:p-6">
              <span className="w-20 shrink-0 overflow-hidden rounded-r-md shadow-lift sm:w-28"><BookCover book={daily} /></span>
              <span className="min-w-0"><span className="text-sm text-moss-ink">{tr('今日推薦', 'Today’s pick')}</span><span className="block font-display text-2xl font-bold">{daily.title}</span><span className="mt-1 block text-ink-2">{daily.coreIdea || daily.summary}</span></span>
            </Link>
            {fact && (
              <section aria-label={tr('貓咪冷知識', 'Cat trivia')} data-testid="trivia" className="flex flex-col rounded-2xl bg-brass-soft p-5 sm:p-6">
                <h2 className="text-lg">{fact.myth ? tr('常見迷思', 'Common myth') : tr('你知道嗎', 'Did you know')}</h2>
                <p className="mt-1 flex-1" aria-live="polite">{fact.text}</p>
                <p className="mt-2 text-sm text-ink-2">{EVIDENCE_LABELS[fact.myth ? 'myth' : 'established'].name}・<Link to={`/book/${fact.book.slug}`} className="text-moss-ink underline underline-offset-4">{fact.book.title}</Link></p>
                <button type="button" className="btn mt-3 self-start" onClick={() => setFact(pickFact(facts, fact))}><Shuffle size={15} aria-hidden />{tr('換一則', 'Another one')}</button>
              </section>
            )}
          </div>
        )}

        {path.length > 1 && (
          <section className="mt-12"><h2 className="text-2xl">{tr('從零看懂三花貓', 'Understand calico cats from scratch')}</h2><p className="mt-1 text-ink-2">{tr('依先備知識排列，一本接一本。', 'Ordered by prerequisites, one book at a time.')}</p>
            <ol className="mt-4 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">{path.map((b, i) => <li key={b.id} className="border-t border-line"><Link to={`/book/${b.slug}`} className="flex min-h-14 items-center gap-3 py-2 hover:text-moss-ink"><span className="w-6 text-center font-display text-xl font-bold text-ink-3">{i + 1}</span><span className="min-w-0 flex-1 font-medium">{b.title}</span>{progressOf(b.id) > 0 && <span className="text-sm tabular-nums text-ink-2">{Math.round(progressOf(b.id) * 100)}%</span>}</Link></li>)}</ol>
          </section>
        )}

        <section className="mt-12"><h2 className="text-2xl">{tr('十二座書架', 'Twelve shelves')}</h2>
          {collection ? (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="shelves">{collection.shelves.map((s) => {
              const n = books.filter((b) => b.categoryIds.includes(s.id)).length
              return <li key={s.id}><Link to={`/library/${CAT_COLLECTION}?shelf=${encodeURIComponent(s.id)}`} className="panel block h-full p-4 hover:border-ink-3"><span className="flex items-baseline justify-between gap-3"><span className="font-display text-lg font-bold">{s.name}</span><span className="text-sm tabular-nums text-ink-2">{n ? tr(`${n} 本`, plural(n, 'book')) : tr('尚無書籍', 'No books yet')}</span></span><span className="block text-sm text-ink-3">{subtitle(s.name, s.englishName)}</span><span className="mt-1 block text-sm text-ink-2">{s.description}</span></Link></li>
            })}</ul>
          ) : <Empty title={tr('找不到貓咪館藏', 'The cat collection was not found')} />}
        </section>
      </div>
    </>
  )
}

function Guides({ facts }: { facts: Fact[] }) {
  const [talk, setTalk] = useState<{ who: Mascot; fact?: Fact }>()
  const speak = (who: Mascot) => setTalk((t) => ({ who, fact: pickFact(facts, t?.fact) }))
  return (
    <div data-testid="guides">
      <div role="status" className="min-h-32 rounded-2xl bg-surface p-4 shadow-soft">
        {talk ? <><p><b>{talk.who.name}</b>　{talk.fact ? talk.who.intro : talk.who.lines[0]}</p>{talk.fact && <><p className="mt-1">{talk.fact.text}</p><Link to={`/book/${talk.fact.book.slug}`} className="mt-1 inline-block text-sm text-moss-ink underline underline-offset-4">{tr('讀', 'Read ')}{tr(`《${talk.fact.book.title}》`, talk.fact.book.title)}</Link></>}</>
          : <p className="text-ink-2">{tr('點一下貓咪，聽牠說一則知識。', 'Click a cat to hear something it knows.')}</p>}
      </div>
      <div className="flex justify-center gap-4 sm:gap-8">{MASCOTS.map((m) => (
        <button key={m.id} type="button" onClick={() => speak(m)} className="group w-40 rounded-2xl p-2 text-center hover:bg-sunken" aria-label={tr(`請${m.name}說一則知識`, `Ask ${m.name} for a fact`)} title={m.personality}>
          <CatFigure look={m.look} label="" className="mx-auto h-36 transition-transform group-hover:-translate-y-1" /><span className="block font-semibold">{m.name}</span><span className="block text-sm text-ink-2">{m.role}</span>
        </button>
      ))}</div>
    </div>
  )
}
