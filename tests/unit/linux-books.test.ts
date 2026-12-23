// Linux 核心書籍：執行書中的 JavaScript 範例，並確認所有原始碼連結都固定在指定的版本。
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { loader, seeded } from './book-code'

/** CFS 在 6.6 被取代，所以那本書固定在最後一個使用它的版本 */
const versionOf = (id: string) => (id === 'linux-cfs' ? 'v6.5' : 'v7.4')
const books = readdirSync('content/books').filter((id) => id.startsWith('linux-'))

/** [書籍, 呼叫書中函式的運算式, 預期結果（JSON）] */
const CASES = [
  ['linux-cfs', String.raw`cfs([1024, 1024, 1024], 12)`, String.raw`[0, 0, 0, 1, 1, 1, 2, 2, 2, 0, 0, 0]`],
  ['linux-cfs', String.raw`cfs([1024, 335], 12)`, String.raw`[0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0]`],
  ['linux-cfs', String.raw`[place(10, 100), place(99, 100), preempts(100, place(10, 100)), preempts(100, 99.5)]`, String.raw`[97, 99, true, false]`],
  ['linux-system-call', String.raw`[dispatch([(a) => a + 1, null], 0, 4), dispatch([(a) => a, null], 1), dispatch([], 9), dispatch([], -1)]`, String.raw`[5, -38, -38, -38]`],
  ['linux-system-call', String.raw`exitToUser(["signal", "resched"], { resched: [], signal: ["resched"] })`, String.raw`["resched", "signal", "resched"]`],
  ['linux-process', String.raw`demo()`, String.raw`[2, 2, 0, 2, 2]`],
  ['linux-scheduler', String.raw`eevdf([[1024, 3], [1024, 1]], 6)`, String.raw`[1, 0, 1, 1, 1, 0]`],
  ['linux-scheduler', String.raw`[eevdf([[1024, 1], [335, 1]], 4000).filter((i) => !i).length / 4000 > 0.74, eevdf([[1024, 1], [335, 1]], 4000).filter((i) => !i).length / 4000 < 0.76]`, String.raw`[true, true]`],
  ['linux-locking', String.raw`demo()`, String.raw`[["B", "C", "D", null], [[null, false, true], [null, true, true], ["C", true, true], ["D", true, true]]]`],
  ['linux-rcu', String.raw`climb(8, 2, [0, 1, 2, 3, 4, 5, 6, 7])`, String.raw`[[1, 2, 1, 3, 1, 2, 1, 3], true]`],
  ['linux-rcu', String.raw`climb(4, 2, [0, 1, 3])`, String.raw`[[1, 2, 1], false]`],
  ['linux-interrupts', String.raw`handleSoftirqs(["RCU", "TIMER"], { TIMER: ["NET_TX"] })`, String.raw`[["TIMER", "RCU", "NET_TX"], false]`],
  ['linux-interrupts', String.raw`[handleSoftirqs(["NET_RX"], { NET_RX: ["NET_RX"] })[0].length, handleSoftirqs(["NET_RX"], { NET_RX: ["NET_RX"] })[1]]`, String.raw`[10, true]`],
  ['linux-page-fault', String.raw`indices(0x7f1234567abc)`, String.raw`[254, 72, 418, 359, 2748]`],
  ['linux-page-fault', String.raw`[classify(null, null, false), classify({write: true, file: false}, null, false), classify({write: true, file: false}, null, true), classify({write: false, file: true}, null, true), classify({write: true, file: false}, {present: false}, false), classify({write: true, file: false}, {present: true, write: false, exclusive: false}, true), classify({write: true, file: false}, {present: true, write: false, exclusive: true}, true)]`, String.raw`["SIGSEGV", "zero page", "zeroed page", "SIGSEGV", "swap in", "copy", "reuse"]`],
  ['linux-page-allocator', String.raw`((b) => [b.alloc(0), b.state(), b.alloc(1), b.release(0, 0) ?? null, b.state(), b.release(2, 1) ?? null, b.state(), b.alloc(4)])(new Buddy(3))`, String.raw`[0, [[1], [2], [4], []], 2, null, [[], [0], [4], []], null, [[], [], [], [0]], null]`],
  ['linux-slab', String.raw`((c) => [Array.from({ length: 9 }, () => c.alloc()), c.trips, c.free(3) ?? null, c.alloc()])(new Cache(4))`, String.raw`[[0, 1, 2, 3, 4, 5, 6, 7, 8], 3, null, 3]`],
  ['linux-slab', String.raw`((c) => { for (let i = 0; i < 9; i++) c.free(i); return [c.trips, c.main.length, c.spare.length] })(new Cache(4))`, String.raw`[1, 1, 4]`],
  ['linux-page-reclaim', String.raw`mglru("ABCADAEAFA", 3, 2)`, String.raw`[6, "BCD"]`],
  ['linux-vfs', String.raw`((r, c) => [lookup(r, "/etc/hosts", c), lookup(r, "/etc/hosts", c), lookup(r, "/link/hosts", c), lookup(r, "/etc/nope", c), lookup(r, "/etc/nope", c), lookup(r, "/etc/hosts/x", c), lookup(r, "/loop", c)[0], lookup(r, "/etc/../..", c)])({ etc: { hosts: 1 }, link: "/etc", loop: "loop" }, new Map())`, String.raw`[["/etc/hosts", 2], ["/etc/hosts", 0], ["/etc/hosts", 1], ["ENOENT", 1], ["ENOENT", 0], ["ENOTDIR", 0], "ELOOP", ["/", 0]]`],
  ['linux-page-cache', String.raw`[windows(1, 32, 5), windows(4, 32, 4), windows(1, 512, 5), windows(16, 32, 2)]`, String.raw`[[4, 8, 16, 32, 32], [8, 16, 32, 32], [4, 16, 64, 128, 256], [32, 32]]`],
  ['linux-io-uring', String.raw`demo()`, String.raw`[[true, true, true, true, false], ["b", "d", "a", "c"], true, 1]`],
  ['linux-network-receive', String.raw`[napi([200, 50, 0, 0, 0]), napi([1, 0, 1, 0, 1])]`, String.raw`[[[64, 64, 64, 58], 1, 0], [[1, 1, 1], 3, 0]]`],
  ['linux-namespaces', String.raw`demo()`, String.raw`[[3, 1, 0], [4, 0, 1], [5, 2, 0]]`],
  ['linux-cgroups', String.raw`demo()`, String.raw`[true, true, [5, 5, 5], true, true, [8, 8, 98]]`],
  ['linux-ebpf', String.raw`[verify([["byte", 1], ["load", 1], ["exit"]]), verify([["byte", 1], ["jge", 1, 16, 3], ["load", 1], ["exit"]]), verify([["load", 2], ["exit"]]), verify([["mov", 1, 0], ["jge", 1, 0, 0], ["exit"]]), verify([["mov", 1, 0], ["add", 1, 1], ["jge", 1, 10, 4], ["jge", 1, 0, 1], ["exit"]]), verify([["mov", 1, 0]])]`, String.raw`["R1 out of range 0..255", "ok", "R2 !read_ok", "too large", "ok", "invalid insn 1"]`],
  ['linux-kprobes', String.raw`demo()`, String.raw`[22, 22, [2, 5, 11], "mul"]`],
  ['linux-ftrace', String.raw`functionGraph([[0, "enter", "vfs_read"], [1, "enter", "copy"], [5, "exit", "copy"], [6, "enter", "copy"], [9, "exit", "copy"], [10, "exit", "vfs_read"]])`, String.raw`{"copy": [2, 7, 7], "vfs_read": [1, 10, 3]}`],
  ['linux-perf', String.raw`[fold([["main", "parse"], ["main", "parse"], ["main", "send"], ["main", "parse"]]), share([["main", "parse"], ["main", "parse"], ["main", "send"], ["main", "parse", "parse"]]), scale(3000, 10, 4), scale(5, 10, 0)]`, String.raw`[{"main;parse": 3, "main;send": 1}, {"main": [0, 100], "parse": [75, 75], "send": [25, 25]}, 7500, 0]`],
]

describe.each(['book.md', 'book.en.md'])('Linux 核心書籍（%s）', (file) => {
  const load = loader(file) as (book: string, names: string[]) => Record<string, any>

  it.each(CASES)('%s：%s', (book, expression, expected) => {
    expect(load(book, [`answer: ${expression}`]).answer).toEqual(JSON.parse(expected))
  })

  it('原始碼連結與摘錄都固定在指定的版本，並附上出處', () => {
    expect(books.length).toBeGreaterThan(0)
    for (const id of books) {
      const md = readFileSync(`content/books/${id}/${file}`, 'utf8').replace(/\r\n/g, '\n')
      const versions = new Set([...md.matchAll(/elixir\.bootlin\.com\/linux\/([^/)\s]+)/g)].map((m) => m[1]))
      for (const version of versions) expect(version, id).toBe(versionOf(id))
      for (const [, header] of md.matchAll(/^```c\n(.*)$/gm)) expect(header, id).toMatch(/^\/\* \S+:\d+ · Linux v\d+\.\d+ · GPL-2\.0 \*\/$/)
      for (const [, version] of md.matchAll(/· Linux (v\S+) · GPL/g)) expect(version, id).toBe(versionOf(id))
    }
  })

  it('EEVDF：每個工作得到的時間接近權重的比例，誤差不超過最長的時間片', () => {
    const { eevdf } = load('linux-scheduler', ['eevdf'])
    const { rand } = seeded(20261224)
    for (let r = 0; r < 60; r++) {
      const tasks = Array.from({ length: rand(2, 4) }, () => [2 ** rand(8, 11), rand(1, 4)])
      const order: number[] = eevdf(tasks, 1000)
      const time = tasks.map(([, slice], i) => slice * order.filter((x) => x === i).length)
      const elapsed = time.reduce((a, b) => a + b, 0), weights = tasks.reduce((a, [w]) => a + w, 0)
      const longest = Math.max(...tasks.map(([, slice]) => slice))
      tasks.forEach(([w], i) => expect(Math.abs(time[i] - (elapsed * w) / weights)).toBeLessThanOrEqual(longest))
    }
  })

  it('CFS：每個工作得到的時間接近權重的比例', () => {
    const { cfs } = load('linux-cfs', ['cfs'])
    const { rand } = seeded(2007)
    for (let r = 0; r < 60; r++) {
      const weights = Array.from({ length: rand(2, 4) }, () => [335, 512, 1024, 2048][rand(0, 3)])
      const line: number[] = cfs(weights, 4000), total = weights.reduce((a, b) => a + b, 0)
      weights.forEach((w, i) => expect(Math.abs(line.filter((x) => x === i).length / 4000 - w / total)).toBeLessThan(0.005))
    }
  })

  it('夥伴系統：配置的區塊對齊且不重疊，全部歸還後恢復原狀', () => {
    const { Buddy } = load('linux-page-allocator', ['Buddy'])
    const { rand } = seeded(1965)
    for (let r = 0; r < 60; r++) {
      const buddy = new Buddy(6), live: [number, number][] = [], used = new Set<number>()
      const pages = ([start, order]: [number, number]) => Array.from({ length: 2 ** order }, (_, i) => start + i)
      for (let k = 0; k < 80; k++) {
        if (live.length && rand(0, 1)) {
          const [block] = live.splice(rand(0, live.length - 1), 1)
          pages(block).forEach((p) => used.delete(p))
          buddy.release(...block)
          continue
        }
        const order = rand(0, 3), start: number | null = buddy.alloc(order)
        if (start === null) continue
        expect(start % 2 ** order).toBe(0)
        for (const p of pages([start, order])) { expect(used.has(p)).toBe(false); used.add(p) }
        live.push([start, order])
      }
      for (const block of live) buddy.release(...block)
      expect(buddy.state()).toEqual([[], [], [], [], [], [], [0]])
    }
  })
})
