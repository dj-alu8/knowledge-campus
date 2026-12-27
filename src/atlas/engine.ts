/**
 * 交通資料查詢。所有頁面、地圖主題與測驗都經過 TrafficIndex；
 * 資料只來自書籍，因此使用者自建或匯入的資料會自動出現在地圖、圖鑑、比較與測驗中。
 */
import { isTraffic, type BookSummary } from '@/core/schema'
import type {
  CountryInfo, MarkingMetadata, ProfileMetadata, QuizMetadata, RegulationMetadata, RuleMetadata, Semantic, SignalMetadata, SignCategory, SignMetadata, WorldEntry,
} from '@/core/traffic'

export interface Entry<M> {
  id: string
  slug: string
  /** 完整書名 */
  title: string
  /** 去掉國名後的名稱 */
  name: string
  code: string
  meta: M
  summary: string
  /** 該採取的行動 */
  action: string
  /** 標為已查證，而且附有官方來源 */
  verified: boolean
  book: BookSummary
}
export type SignEntry = Entry<SignMetadata>
export type SignalEntry = Entry<SignalMetadata>
export type MarkingEntry = Entry<MarkingMetadata>
export type RuleEntry = Entry<RuleMetadata>
export type RegulationEntry = Entry<RegulationMetadata>
export type QuizEntry = Entry<QuizMetadata>
export type ProfileEntry = Entry<ProfileMetadata>

export interface TrafficCountry { code: string; iso2?: string; name: string; continent?: string; flag?: string; profile?: ProfileEntry }

export interface TrafficBase {
  countries: (CountryInfo & { englishName: string })[]
  /** id → 分類、名稱、含義、相似語意（已依語言選好） */
  semantics: Map<string, Semantic>
  markingKinds: Map<string, string>
  world: Record<string, WorldEntry>
}

/** 「停車再開（臺灣）」→「停車再開」 */
export const bareName = (title: string): string => title.replace(/\s*（[^（）]*）$|\s+\([^()]*\)$/, '') || title

const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => { const list = m.get(k); if (list) list.push(v); else m.set(k, [v]) }

export class TrafficIndex {
  readonly countries: TrafficCountry[] = []
  readonly countryByCode = new Map<string, TrafficCountry>()
  readonly signs: SignEntry[] = []
  readonly signals: SignalEntry[] = []
  readonly markings: MarkingEntry[] = []
  readonly rules: RuleEntry[] = []
  readonly regulations: RegulationEntry[] = []
  readonly quiz: QuizEntry[] = []
  readonly byId = new Map<string, Entry<unknown>>()
  readonly signsOf = new Map<string, SignEntry[]>()
  readonly signsBySemantic = new Map<string, SignEntry[]>()
  readonly markingsByKind = new Map<string, MarkingEntry[]>()

  constructor(books: readonly BookSummary[], readonly base: TrafficBase) {
    const profiles = new Map<string, ProfileEntry>()
    for (const book of books) {
      if (!isTraffic(book.type)) continue
      const meta = book.metadata as SignMetadata
      const e: Entry<never> = {
        id: book.id, slug: book.slug, title: book.title, name: bareName(book.title), code: meta.countryCode ?? '', meta: meta as never, summary: meta.meaning ?? book.summary, action: meta.requiredAction ?? book.coreIdea,
        verified: meta.verification === 'verified' && !!meta.officialSource, book,
      }
      this.byId.set(e.id, e)
      if (book.type === 'traffic-profile') { if (e.code) profiles.set(e.code, e) }
      else if (book.type === 'traffic-sign') {
        this.signs.push(e)
        push(this.signsOf, e.code, e)
        if (meta.semanticId) push(this.signsBySemantic, meta.semanticId, e)
      } else if (book.type === 'traffic-signal') this.signals.push(e)
      else if (book.type === 'road-marking') {
        this.markings.push(e)
        if (meta.semanticId) push(this.markingsByKind, meta.semanticId, e)
      } else if (book.type === 'traffic-rule') this.rules.push(e)
      else if (book.type === 'traffic-regulation') this.regulations.push(e)
      else this.quiz.push(e)
    }
    const add = (c: TrafficCountry) => { this.countries.push(c); this.countryByCode.set(c.code, c) }
    for (const c of base.countries) add({ code: c.code, iso2: c.iso2, name: c.name, continent: c.continent, flag: c.flag, profile: profiles.get(c.code) })
    // 使用者新增的國家：只要有任何一筆交通資料就會出現
    const extra = new Set([...profiles.keys(), ...[...this.byId.values()].map((e) => e.code)])
    for (const code of extra) if (code && !this.countryByCode.has(code)) add({ code, name: profiles.get(code)?.name.replace(/交通檔案$|^Traffic in (the )?/g, '') || code, profile: profiles.get(code) })
  }

  /** 某個時間點的行駛方向；沒有這一年的查證紀錄時 certain 為 false，回傳現行方向 */
  sideAt(code: string, year?: number): { side: 'left' | 'right'; certain: boolean; changed?: string } | undefined {
    const w = this.base.world[code]
    const side = this.countryByCode.get(code)?.profile?.meta.drivingSide ?? w?.side
    if (!side) return undefined
    const changed = w?.side === side ? w.changed : undefined
    if (year === undefined) return { side, certain: true, changed }
    if (changed && year < Number(changed.slice(0, 4))) return { side: side === 'left' ? 'right' : 'left', certain: true, changed }
    return { side, certain: !!changed || year >= NOW, changed }
  }

  /** 火車與汽車是否靠相反的一側；火車依路線而異，或缺少任一方時不判斷 */
  railOpposite(code: string): boolean | undefined {
    const rail = this.countryByCode.get(code)?.profile?.meta.rail?.side, road = this.sideAt(code)?.side
    return rail && rail !== 'mixed' && road ? rail !== road : undefined
  }

  /** 代表性標誌：同一國家可能有多個，優先取已查證且有圖片的 */
  signFor(code: string, semantic: string): SignEntry | undefined {
    const list = this.signsOf.get(code)?.filter((s) => s.meta.semanticId === semantic) ?? []
    return [...list].sort((a, b) => Number(b.verified) - Number(a.verified) || Number(!!b.meta.image) - Number(!!a.meta.image))[0]
  }

  /** 該國警告標誌最常見的外形與底色；少於三個標誌時不推論 */
  warningStyle(code: string): 'triangle-white' | 'triangle-yellow' | 'diamond-yellow' | 'other' | undefined {
    const list = this.signsOf.get(code)?.filter((s) => s.meta.category === 'warning') ?? []
    if (list.length < 3) return undefined
    const count = new Map<string, number>()
    for (const { meta } of list) {
      const yellow = meta.colors?.includes('yellow')
      const k = meta.shape === 'triangle-up' ? (yellow ? 'triangle-yellow' : 'triangle-white') : meta.shape === 'diamond' && yellow ? 'diamond-yellow' : 'other'
      count.set(k, (count.get(k) ?? 0) + 1)
    }
    return [...count].sort((a, b) => b[1] - a[1])[0][0] as 'other'
  }

  /** 完整度：這個國家每一種資料的筆數 */
  coverage(code: string) {
    const signs = this.signsOf.get(code) ?? []
    const of = <T>(list: Entry<T>[]) => list.filter((e) => e.code === code)
    return { signs, verifiedSigns: signs.filter((s) => s.verified).length, signals: of(this.signals), markings: of(this.markings), rules: of(this.rules), regulations: of(this.regulations) }
  }

  semanticName(id: string): string { return this.base.semantics.get(id)?.name ?? id }
  semanticsWith(min: number): { id: string; name: string; category: SignCategory; signs: SignEntry[] }[] {
    return [...this.signsBySemantic].flatMap(([id, signs]) => {
      const s = this.base.semantics.get(id)
      return new Set(signs.map((x) => x.code)).size >= min ? [{ id, name: s?.name ?? signs[0].name, category: s?.category ?? signs[0].meta.category ?? 'local', signs }] : []
    }).sort((a, b) => b.signs.length - a.signs.length)
  }
}
export const NOW = new Date().getFullYear()

export interface SignFilter { country?: string; category?: string; shape?: string; q?: string; status?: string }
export function filterSigns(ix: TrafficIndex, f: SignFilter): SignEntry[] {
  const words = (f.q ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  return ix.signs.filter((s) => {
    if (f.country && s.code !== f.country) return false
    if (f.category && s.meta.category !== f.category) return false
    if (f.shape && s.meta.shape !== f.shape) return false
    if (f.status && (f.status === 'verified') !== s.verified) return false
    if (!words.length) return true
    const hay = [s.title, s.book.englishTitle, s.meta.localName, s.meta.officialCode, s.summary, s.code, ix.semanticName(s.meta.semanticId ?? '')].join(' ').toLowerCase()
    return words.every((w) => hay.includes(w))
  })
}
