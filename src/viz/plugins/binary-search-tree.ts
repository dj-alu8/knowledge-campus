import { tr } from '@/core/i18n'
import { parseNumbers, randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GraphView, type Mark } from '../types'

interface Input { keys: number[]; find: number }
interface Node { key: number; left: Node | null; right: Node | null }

const height = (n: Node | null): number => (n ? 1 + Math.max(height(n.left), height(n.right)) : 0)

/** 節點位置由最終的樹決定，插入過程中不會跳動：x 依大小順序，y 依深度 */
function layout(keys: number[]) {
  const depth = new Map<number, number>()
  for (const k of keys) {
    // 新節點的父節點，就是目前已插入的鍵中最接近的較小者與較大者之中較深的那個
    const smaller = [...depth.keys()].filter((x) => x < k), larger = [...depth.keys()].filter((x) => x > k)
    const near = [Math.max(...smaller), Math.min(...larger)].map((x) => depth.get(x) ?? -1)
    depth.set(k, Math.max(...near) + 1)
  }
  const sorted = [...keys].sort((a, b) => a - b)
  const gapX = Math.min(56, 484 / Math.max(1, keys.length - 1)), gapY = Math.min(80, 280 / Math.max(1, ...depth.values()))
  return (k: number) => ({ x: Math.round(300 + (sorted.indexOf(k) - (keys.length - 1) / 2) * gapX), y: Math.round(34 + depth.get(k)! * gapY) })
}

export default definePlugin<Input>({
  id: 'binary-search-tree',
  title: tr('二元搜尋樹的插入與搜尋', 'Binary Search Tree Insertion and Search'),
  code: [
    { text: 'insert(k):', label: 'start' },
    { text: tr('    從根開始比較', '    compare from the root'), label: 'start' },
    { text: tr('    k 較小 → 往左；k 較大 → 往右', '    k smaller → left;  k larger → right'), label: 'go' },
    { text: tr('    走到空位置：掛上新節點 k', '    at an empty place: attach a new node k'), label: 'attach' },
    { text: 'search(k):', label: 'search' },
    { text: tr('    相等 → 找到', '    equal → found'), label: 'found' },
    { text: tr('    較小 → 往左；較大 → 往右', '    smaller → left;  larger → right'), label: 'step' },
    { text: tr('    走到空位置 → 不存在', '    at an empty place → not present'), label: 'missing' },
  ],
  fields: [
    { key: 'keys', label: tr('依序插入的鍵', 'Keys to insert, in order'), hint: tr('最多 10 個不重複的整數。試試由小到大輸入，看樹變成什麼形狀', 'Up to 10 distinct integers. Try them in increasing order and watch the shape') },
    { key: 'find', label: tr('要搜尋的鍵', 'Key to search for') },
  ],
  defaultInput: { keys: '8, 3, 10, 1, 6, 14, 4, 7, 13', find: '6' },
  randomInput(random = Math.random) {
    const keys = new Set<number>()
    const n = randomInt(random, 6, 10)
    while (keys.size < n) keys.add(randomInt(random, 1, 99))
    const list = [...keys]
    return { keys: list.join(', '), find: String(random() < 0.7 ? list[randomInt(random, 0, n - 1)] : randomInt(random, 1, 99)) }
  },
  parse(raw) {
    const keys = parseNumbers(raw.keys, { max: 10 })
    if (new Set(keys).size !== keys.length) throw new Error(tr('鍵不可以重複', 'Keys must not repeat'))
    return { keys, find: parseWhole(raw.find, tr('要搜尋的鍵', 'The key to search for'), -999, 999) }
  },
  run({ keys, find }) {
    const C = tr('比較', 'Comparisons')
    const rec = new StepRecorder([C])
    const place = layout(keys)
    const root: Node = { key: keys[0], left: null, right: null }

    const snap = (code: string, k: number, explanation: string, { reason, at, path = [] }: { reason?: string; at?: [number, Mark]; path?: number[] } = {}) => {
      const nodes: GraphView['nodes'] = [], edges: GraphView['edges'] = []
      const walk = (n: Node) => {
        nodes.push({ id: String(n.key), ...place(n.key), note: '', mark: at?.[0] === n.key ? at[1] : path.includes(n.key) ? 'pivot' : undefined })
        for (const c of [n.left, n.right]) {
          if (!c) continue
          edges.push({ from: String(n.key), to: String(c.key), mark: path.includes(n.key) && (path.includes(c.key) || at?.[0] === c.key) ? 'active' : undefined })
          walk(c)
        }
      }
      walk(root)
      rec.record({ code, explanation, reason, view: { kind: 'graph', directed: false, nodes, edges }, variables: { k, [tr('節點數', 'nodes')]: nodes.length, [tr('高度（邊）', 'height (edges)')]: height(root) - 1 } })
    }

    snap('attach', keys[0], tr(`樹是空的，${keys[0]} 成為根。`, `The tree is empty, so ${keys[0]} becomes the root.`), { at: [keys[0], 'changed'] })
    for (const k of keys.slice(1)) {
      const path: number[] = []
      for (let n = root; ;) {
        rec.count(C)
        const side = k < n.key ? 'left' : 'right'
        const [sign, zh] = side === 'left' ? ['<', '左'] : ['>', '右']
        snap(path.length ? 'go' : 'start', k, tr(`插入 ${k}：${k} ${sign} ${n.key}，往${zh}。`, `Insert ${k}: ${k} ${sign} ${n.key}, go ${side}.`), { at: [n.key, 'active'], path })
        path.push(n.key)
        const next = n[side]
        if (!next) {
          n[side] = { key: k, left: null, right: null }
          snap('attach', k, tr(`${n.key} 的${zh}邊是空的，把 ${k} 掛在這裡。`, `The ${side} of ${n.key} is empty. Attach ${k} here.`), { reason: tr('只新增一個節點，其他節點都不必搬動。', 'Only one node is added; nothing else has to move.'), at: [k, 'changed'], path })
          break
        }
        n = next
      }
    }

    snap('search', find, tr(`樹建好了，開始搜尋 ${find}。`, `The tree is complete. Now search for ${find}.`))
    const path: number[] = []
    for (let n: Node | null = root; n;) {
      rec.count(C)
      if (n.key === find) {
        snap('found', find, tr(`找到 ${find}，只比較了 ${path.length + 1} 次。`, `Found ${find} after ${path.length + 1} comparison${path.length ? 's' : ''}.`), { reason: tr(`比較次數不會超過樹的層數 ${height(root)}。`, `The number of comparisons never exceeds the number of levels, ${height(root)}.`), at: [find, 'done'], path })
        return rec.steps
      }
      const left: boolean = find < n.key
      snap('step', find, tr(`${find} ${left ? '<' : '>'} ${n.key}，往${left ? '左' : '右'}。`, `${find} ${left ? '<' : '>'} ${n.key}, go ${left ? 'left' : 'right'}.`), {
        reason: left ? tr(`${n.key} 右子樹的鍵都更大，全部可以略過。`, `All keys in the right subtree of ${n.key} are larger and can be skipped.`) : tr(`${n.key} 左子樹的鍵都更小，全部可以略過。`, `All keys in the left subtree of ${n.key} are smaller and can be skipped.`),
        at: [n.key, 'active'], path,
      })
      path.push(n.key)
      n = left ? n.left : n.right
    }
    snap('missing', find, tr(`走到空位置，${find} 不在樹中。`, `An empty place is reached, so ${find} is not in the tree.`), { reason: tr('如果它存在，一定會在這條路線上。', 'If it existed, it would have to be on this route.'), path })
    return rec.steps
  },
})
