import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { loadHistory } from '../../build/history-content'
import { loadLandmarks } from '../../build/landmark-content'
import { loadTraffic } from '../../build/traffic-content'

const roots: string[] = []
/** 只放測試需要的檔案；產生器必須回報問題，而不是丟出例外 */
const site = (files: Record<string, string>) => {
  const root = mkdtempSync(join(tmpdir(), 'kc-gen-'))
  roots.push(root)
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, 'content', name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
  }
  return root
}
afterEach(() => { for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true }) })
const said = (errors: { where: string; message: string }[]) => errors.map((e) => `${e.where}｜${e.message}`).join('\n')

const COUNTRY = `
sources:
  un-sign: [公約, Convention, 'https://example.org/un']
  wikidata: [Wikidata, Wikidata, 'https://example.org/wd']
countries:
  - { code: TWN, iso2: TW, zh: 臺灣, en: Taiwan, native: 臺灣, langs: [[華語], [Mandarin]], continent: asia, unit: km/h, standard: other, level: basic, s: [簡介, Summary] }
`
const traffic = (extra: Record<string, string>) => loadTraffic(site({ 'traffic/countries.yaml': COUNTRY, 'traffic/world.json': '{"TWN":{"side":"right"}}', ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [`traffic/${k}`, v])) }))

describe('內建資料產生器遇到錯誤的內容', () => {
  it('沒有資料夾時回傳空的結果', () => {
    const root = site({})
    for (const load of [loadHistory, loadTraffic, loadLandmarks]) expect(load(root)).toMatchObject({ entries: [], errors: [] })
  })
  it('YAML 無法解析、不是清單或項目不是物件時指出檔案', () => {
    expect(said(loadLandmarks(site({ 'landmarks/a.yaml': '- id: [未結束', 'landmarks/b.yaml': 'id: x', 'landmarks/c.yaml': '- ' })).errors)).toMatch(/landmarks\/a\.yaml｜.+[\s\S]*landmarks\/b\.yaml｜檔案內容必須是清單[\s\S]*landmarks\/c\.yaml#\?｜/)
    expect(said(loadHistory(site({ 'history/events.yaml': 'x: 1', 'history/stages.yaml': '{', 'history/other.yaml': '' })).errors)).toMatch(/history\/other\.yaml｜不認得的檔名/)
  })
  it('歷史條目引用的文獻排在百科之前；只讀過摘要的會標示，缺少或沒人引用的會回報', () => {
    const files = {
      'history/people.yaml': "- { id: a, zh: 甲, en: A, wiki: A, d: ['1500'], s: 某人。, S: Someone. }\n",
      'history/sources.yaml': "- { id: book, title: 史書, source: 某館, url: 'https://example.org/1', read: text }\n- { id: paper, title: Paper, year: 2000, source: Journal, url: 'https://example.org/2', read: abstract }\n",
      'history/details.yaml': '- { id: a, src: [book, paper], v: 看法, V: View }\n',
    }
    const good = loadHistory(site(files))
    expect(good.errors).toEqual([])
    expect(good.entries[0].book.references.map((r) => [r.title, r.source, r.verified])).toEqual([['史書', '某館', true], ['Paper', 'Journal（摘要 abstract）', true], ['A', 'Wikipedia (CC BY-SA 4.0)', false]])
    expect(said(loadHistory(site({ ...files, 'history/details.yaml': '- { id: a, src: [book, none] }\n' })).errors)).toBe('history/details.yaml#a｜sources.yaml 沒有這份文獻：none\nhistory/sources.yaml#paper｜沒有任何條目引用這份文獻')
  })
  it('交通資料引用不存在的來源時回報並略過，其他資料照常產生', () => {
    const r = traffic({
      'signals.yaml': "signals:\n  - { c: TWN, key: a, kind: vehicle, zh: 號誌, en: Signal, layout: vertical, lamps: 'r:red', src: [沒有, 第 1 條], phases: [[r, 3, 紅, Red, 停, Stop, 停下, Stop]] }\n",
      'markings.yaml': "kinds: { line: [lane, solid, 線, Line] }\nmarkings:\n  - { c: TWN, key: line, zh: 線, en: Line, l: white solid, x: 'yes', k: 'no', src: [沒有, 第 1 條], m: [意義, Meaning] }\n",
      'regulations.yaml': '- { id: r, c: TWN, src: 沒有, zh: 法規, en: Law, scope: [範圍, Scope] }\n',
      'rules.yaml': 'TWN:\n  - [right-turn-on-red, 規則, Rule, 內容, Text, 動作, Action, 沒有, 第 1 條]\n',
    })
    for (const at of ['signals.yaml#TWN-a', 'markings.yaml#TWN-line', 'regulations.yaml#r']) expect(said(r.errors)).toContain(`traffic/${at}｜沒有這個來源：沒有`)
    expect(r.entries.map((e) => e.book.id)).toEqual(['traffic-tw'])
  })
  it('缺少共用來源（公約、Wikidata）時回報，不會中斷', () => {
    const r = loadTraffic(site({ 'traffic/countries.yaml': COUNTRY.replace(/ {2}un-sign.*\n/, '') }))
    expect(said(r.errors)).toContain('沒有這個來源：un-sign')
    expect(r.entries).toHaveLength(1)
  })
  it('景點的中英文必須成對', () => {
    const base = 'id: x, zh: 某地, en: Place, wiki: Place, k: water, cont: asia, cc: [TWN], d: 古, D: old, s: 簡介。, S: Text., o: 成因, O: Origin, l: 看點, L: Look, at: [1, 2]'
    const r = loadLandmarks(site({ 'landmarks/a.yaml': `- { ${base}, c: 甲、乙, C: A, n: 補充 }\n` }))
    expect(said(r.errors)).toBe('landmarks#x｜c 與 C 的國家數量必須相同\nlandmarks#x｜n 與 N 必須同時提供中文與英文')
    const mega = loadLandmarks(site({ 'landmarks/a.yaml': `- { ${base.replace('k: water', 'k: mega-engineering')}, c: 甲, C: A }\n` }))
    expect(said(mega.errors)).toBe('landmarks#x｜超級工程與科學設施必須提供核心規格 sp')
  })
})
