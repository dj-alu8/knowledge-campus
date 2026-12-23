---
id: trie
slug: trie
title: "字典樹 Trie"
englishTitle: "Trie"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/tree]
tags: ["前綴","字串","自動完成"]
difficulty: intermediate
summary: "每條邊代表一個字元的樹。查詢的時間只與字串長度有關，與收錄多少字無關，並天生支援前綴查詢。"
coreIdea: "共同的開頭只存一次，沿著字元往下走就是在拼字。"
cover: { motif: string/match, palette: cream }
metadata:
  timeComplexity: { best: "O(L)", average: "O(L)", worst: "O(L)" }
  spaceComplexity: "O(N)"
  complexityAssumptions: "L 為字串長度，N 為所有字串的總字元數；假設由一個節點找到指定字元的子節點為 O(1)。"
  constraints: ["節點與指標多，短而分散的字串很耗空間","節點分散，對快取不友善"]
  applications: ["輸入法與搜尋框的自動完成","路由器的最長前綴匹配","拼字檢查"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: hash-table, note: "節點常以雜湊表記錄子節點" }
  - { type: alternative, targetId: binary-search-tree, note: "每次比較整個鍵，而不是逐一字元" }
  - { type: related, targetId: kmp, note: "把同樣的想法加上失敗指標，就能同時比對多個模式" }
references:
  - { title: "Trie Memory", authors: "Edward Fredkin", year: 1960, source: "Communications of the ACM 3(9), 490–499", url: "https://doi.org/10.1145/367390.367400", verified: true }
  - { title: "PATRICIA—Practical Algorithm To Retrieve Information Coded in Alphanumeric", authors: "Donald R. Morrison", year: 1968, source: "Journal of the ACM 15(4), 514–534", url: "https://doi.org/10.1145/321479.321481", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

Trie 是一棵以字元為路標的樹。從根往下走，經過的字元連起來就是一個前綴；在字的結尾做一個記號。

收錄 `to`、`tea`、`ten`：

```mermaid
flowchart TD
  R(( )) -->|t| T((t))
  T -->|o| O(["to ✓"])
  T -->|e| E((te))
  E -->|a| A(["tea ✓"])
  E -->|n| N(["ten ✓"])
```

`t` 只存一次，`te` 也只存一次。

## 為什麼需要它？

想列出所有以 `te` 開頭的字：

- [[hash-table|雜湊表]]必須檢查每一個字，因為雜湊會打散相似的鍵。
- Trie 走兩步到達 `te`，它底下的整棵子樹就是答案。

## 複雜度摘要

長度為 $L$ 的字，加入與查詢都是 $O(L)$，不論已收錄一百或一百萬個字。

# 建立直覺 {#intuition level=2}

## 生活化比喻

查紙本字典時，你先翻到 T，再找 TE，再找 TEA。每多看一個字母，範圍就縮小一次。你從不需要把 TEA 和字典裡的其他字逐一比較。

## 想法的轉折

大多數結構把鍵當成一個整體來比較。但字串有內部結構：很多字的開頭相同。與其重複存放與比較相同的開頭，不如把它們**合併成同一條路徑**。

# 運作原理 {#how-it-works level=3}

## 加入

從根開始，對每個字元：若沒有對應的子節點就建立一個，然後走過去。走完後把最後的節點標記為「字的結尾」。

## 查詢

用同樣方式往下走。中途無路可走代表不存在。走完之後還要看有沒有結尾記號：只收錄 `tea` 時，`te` 是前綴但不是一個字。

## 自動完成

1. 走到前綴對應的節點。
2. 走訪它底下的整棵子樹，把每個有記號的路徑收集起來。

若子節點依字母順序走訪，結果自然就是字典順序。

## 刪除

先取消結尾記號，再由下往上移除「沒有子節點也沒有記號」的節點。

# 深入分析 {#deep-dive level=4}

## 與雜湊表的差別

兩者查詢長度 $L$ 的字都要 $O(L)$，因為計算雜湊值也得讀完整個字串。差別在於：

| | 雜湊表 | Trie |
| --- | --- | --- |
| 查不存在的字 | 仍要讀完整個字 | 第一個不符的字元就停 |
| 前綴查詢 | 需要掃描全部 | 直接支援 |
| 依序列出 | 需要另外排序 | 直接支援 |
| 記憶體 | 較省 | 指標多，可能高出許多 |

## 空間問題與壓縮

最壞情況每個字元一個節點，而節點本身比一個字元大得多。如果某段路徑每個節點都只有一個子節點，就可以把整段壓成一條帶著字串的邊，稱為**壓縮 Trie**（radix tree）。壓縮後的節點數不超過字數的兩倍，與字串長度無關。

## 以位元為字元

把 IP 位址看成 0 與 1 的字串，路由表就是一棵二元 Trie。一路往下走並記住最後一個有記號的節點，就得到**最長前綴匹配**。

# 程式實作 {#implementation level=5}

## 加入、查詢與自動完成

```python
class Trie:
    def __init__(self):
        self._root = {}
        self._END = object()         # 結尾記號，不會與任何字元相同

    def add(self, word):
        node = self._root
        for ch in word:
            node = node.setdefault(ch, {})
        node[self._END] = True

    def _walk(self, text):
        node = self._root
        for ch in text:
            if ch not in node:
                return None
            node = node[ch]
        return node

    def has(self, word):
        node = self._walk(word)
        return node is not None and self._END in node

    def starting_with(self, prefix):
        out = []
        def visit(node, text):
            if self._END in node:
                out.append(text)
            for ch in sorted(k for k in node if k is not self._END):
                visit(node[ch], text + ch)
        start = self._walk(prefix)
        if start is not None:
            visit(start, prefix)
        return out
```

```javascript
class Trie {
  constructor() {
    this.root = { next: new Map(), end: false }
  }
  add(word) {
    let node = this.root
    for (const ch of word) {
      if (!node.next.has(ch)) node.next.set(ch, { next: new Map(), end: false })
      node = node.next.get(ch)
    }
    node.end = true
  }
  walk(text) {
    let node = this.root
    for (const ch of text) {
      node = node.next.get(ch)
      if (!node) return null
    }
    return node
  }
  has(word) {
    return Boolean(this.walk(word)?.end)
  }
  startingWith(prefix) {
    const out = []
    const visit = (node, text) => {
      if (node.end) out.push(text)
      for (const ch of [...node.next.keys()].sort()) visit(node.next.get(ch), text + ch)
    }
    const start = this.walk(prefix)
    if (start) visit(start, prefix)
    return out
  }
}
```

## 常見錯誤

1. **沒有區分「前綴」與「字」。** 必須有結尾記號。
2. **每個節點固定配置 26 格。** 遇到中文、大小寫或符號就不夠用，也很浪費，用對應表較安全。
3. **刪除時移除了其他字仍在使用的節點。**

# 延伸學習 {#beyond level=6}

## 實務應用

- 搜尋框、程式編輯器與手機鍵盤的自動完成。
- 路由器依最長前綴決定封包的去向。
- 在大量關鍵字中同時搜尋：替 Trie 加上失敗指標，就是 Aho–Corasick 演算法，它推廣了 [[kmp|KMP]] 的想法。

## 何時不適合

只需要判斷某個字是否存在，而且不需要前綴或順序時，雜湊表更簡單也更省空間。
