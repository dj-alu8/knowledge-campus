/** Markdown 擴充：內部知識連結與多語言程式碼分頁 */
import type { Code, Parent, PhrasingContent, Root } from 'mdast'
import { SKIP, visit } from 'unist-util-visit'
import { WIKI_LINK } from '@/core/markdown-book'

/** [[slug]] 或 [[slug|顯示文字]] → 內部連結。行內程式碼不受影響。 */
export function remarkWikiLinks() {
  return (tree: Root) => {
    visit(tree, 'text', (node, index, parent) => {
      if (index === undefined || !parent || parent.type === 'link') return
      const parts: PhrasingContent[] = []
      let last = 0
      for (const m of node.value.matchAll(WIKI_LINK)) {
        if (m.index > last) parts.push({ type: 'text', value: node.value.slice(last, m.index) })
        parts.push({ type: 'link', url: `#kc:${m[1]}`, children: m[2] ? [{ type: 'text', value: m[2] }] : [] })
        last = m.index + m[0].length
      }
      if (!parts.length) return
      if (last < node.value.length) parts.push({ type: 'text', value: node.value.slice(last) })
      parent.children.splice(index, 1, ...parts)
      return [SKIP, index + parts.length]
    })
  }
}

const TABBED = new Set(['cpp', 'c++', 'python', 'py', 'javascript', 'js', 'typescript', 'ts', 'java', 'go', 'rust', 'c'])

/** 連續且語言不同的程式碼區塊合併為同一組分頁 */
export function remarkCodeTabs() {
  return (tree: Root) => {
    visit(tree, (node) => {
      if (!('children' in node)) return
      const parent = node as Parent
      for (let i = 0; i < parent.children.length; i++) {
        const group: Code[] = []
        for (let j = i; j < parent.children.length; j++) {
          const c = parent.children[j]
          if (c.type !== 'code' || !TABBED.has(c.lang ?? '') || group.some((g) => g.lang === c.lang)) break
          group.push(c)
        }
        if (group.length < 2) continue
        parent.children.splice(i, group.length, {
          type: 'code', lang: 'code-tabs', value: JSON.stringify(group.map((g) => ({ lang: g.lang, code: g.value }))),
        } as Code)
      }
    })
  }
}
