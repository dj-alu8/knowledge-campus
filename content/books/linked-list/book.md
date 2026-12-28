---
id: linked-list
slug: linked-list
title: "鏈結串列"
englishTitle: "Linked List"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/linear]
tags: ["指標","節點","串列"]
difficulty: beginner
summary: "由節點串成的序列。已知位置時插入與刪除只需改動指標，但要找第 i 個元素必須一路走過去。"
coreIdea: "不要求元素相鄰，只讓每個節點記得下一個在哪裡。"
cover: { motif: structure, palette: sky }
metadata:
  spaceComplexity: "O(n)"
  complexityAssumptions: "插入與刪除的 O(1) 以「已經持有該位置的節點」為前提；若要先尋找，整體為 O(n)。"
  constraints: ["不能以索引直接存取","每個節點要多存指標","節點分散，對快取不友善"]
  applications: ["LRU 快取的使用順序","作業系統的行程與空閒區塊清單","雜湊表的碰撞鏈"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: "比較各種操作的代價" }
  - { type: alternative, targetId: dynamic-array, note: "需要索引或循序掃描時通常更快" }
  - { type: used-by, targetId: hash-table, note: "用鏈結法存放碰撞的元素" }
  - { type: used-by, targetId: page-replacement, note: "LRU 以雙向串列維護使用順序" }
  - { type: related, targetId: cpu-cache, note: 為什麼走訪串列常比陣列慢很多 }
references:
  - { title: "A Pragmatic Implementation of Non-blocking Linked-Lists", authors: "Timothy L. Harris", year: 2001, source: "Lecture Notes in Computer Science (DISC 2001), 300–314", url: "https://doi.org/10.1007/3-540-45414-4_21", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

鏈結串列由許多**節點**組成。每個節點存一個值，以及指向下一個節點的指標。只要記住第一個節點（head），就能順著指標走完全部。

```mermaid
flowchart LR
  H([head]) --> A[3] --> B[8] --> C[5] --> N([無])
```

## 為什麼需要它？

陣列在中間插入要搬動後面所有元素。鏈結串列的元素不必相鄰，插入時只改兩個指標，其他元素完全不動。

## 複雜度摘要

| 操作 | 時間 |
| --- | --- |
| 開頭插入、刪除 | $O(1)$ |
| 已知節點之後插入 | $O(1)$ |
| 找第 $i$ 個或搜尋值 | $O(n)$ |

# 建立直覺 {#intuition level=2}

## 生活化比喻

尋寶遊戲的每張紙條只寫著「下一張在哪裡」。紙條可以散布在任何地方，想在中間多加一站，只要改寫前一張紙條。但如果有人問「第 10 站在哪裡？」，你只能從第一張開始，一站一站走。

## 一步步想到它

1. 陣列的代價來自「必須相鄰」。
2. 如果不相鄰，就需要另外記錄順序。
3. 最簡單的記錄方式，是讓每個元素自己帶著「下一個是誰」。

我們用「直接跳到第 $i$ 個」的能力，換到「不必搬移」的能力。

# 運作原理 {#how-it-works level=3}

## 插入

在節點 `p` 之後插入新節點 `x`，順序很重要：

1. 先設 `x.next = p.next`。
2. 再設 `p.next = x`。

如果先做第 2 步，原本的後半段就沒有人記得了，整段會遺失。

## 刪除

刪除 `p` 的下一個節點：`p.next = p.next.next`。單向串列要刪除某個節點，必須知道它的**前一個**節點；雙向串列因為多存 `prev`，拿到節點就能直接刪除。

## 反轉

走訪時讓每個指標轉向，只需要三個變數：

| 步驟 | prev | cur | 已反轉的部分 |
| :-: | --- | --- | --- |
| 開始 | 無 | 1 | （空） |
| 1 | 1 | 2 | 1 |
| 2 | 2 | 3 | 2 → 1 |
| 3 | 3 | 無 | 3 → 2 → 1 |

# 深入分析 {#deep-dive level=4}

## 反轉為什麼正確？

**不變量**：每次迴圈開始時，`prev` 是已處理部分的反轉結果，`cur` 是尚未處理部分的開頭，兩者合起來包含全部節點。

- 開始時已處理部分為空，成立。
- 每一輪先記住 `next`，再把 `cur` 接到 `prev` 前面，已處理部分多一個節點且仍是反轉的。
- `cur` 為空時全部處理完，`prev` 就是反轉後的開頭。

## 龜兔賽跑：偵測環

若串列尾端又接回中間，走訪永遠不會結束。讓一個指標每次走一步、另一個走兩步：進入環之後，兩者的距離每輪減少 1，必定相遇。時間 $O(n)$，空間 $O(1)$。

## 實務上的代價

- 每個節點至少多一個指標，存小型資料時額外空間可能比資料還大。
- 節點分散在記憶體各處，走訪常要等待記憶體，所以理論上同為 $O(n)$，仍可能比陣列慢很多。
- 「中間插入 $O(1)$」常被誤用：如果要先走到那個位置，總共還是 $O(n)$。

# 程式實作 {#implementation level=5}

## 反轉與偵測環

```python
class Node:
    def __init__(self, value, next=None):
        self.value, self.next = value, next

def from_list(values):
    head = None
    for v in reversed(values):
        head = Node(v, head)
    return head

def to_list(head):
    out = []
    while head:
        out.append(head.value)
        head = head.next
    return out

def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next               # 先記住下一個
        cur.next = prev
        prev, cur = cur, nxt
    return prev

def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False
```

```javascript
function fromList(values) {
  let head = null
  for (let i = values.length - 1; i >= 0; i--) head = { value: values[i], next: head }
  return head
}

function toList(head) {
  const out = []
  for (let p = head; p; p = p.next) out.push(p.value)
  return out
}

function reverse(head) {
  let prev = null
  let cur = head
  while (cur) {
    const next = cur.next            // 先記住下一個
    cur.next = prev
    prev = cur
    cur = next
  }
  return prev
}

function hasCycle(head) {
  let slow = head
  let fast = head
  while (fast && fast.next) {
    slow = slow.next
    fast = fast.next.next
    if (slow === fast) return true
  }
  return false
}
```

## 常見錯誤

1. **改指標前沒有先記住下一個。** 後半段會遺失。
2. **忘記處理空串列或只有一個節點。**
3. **刪除第一個節點時沒有更新 head。** 在最前面放一個不存資料的「哨兵節點」，可以讓所有刪除都用同一種寫法。

# 延伸學習 {#beyond level=6}

## 實務應用

- **LRU 快取**：[[hash-table|雜湊表]]找到節點，雙向串列把它移到最前面，兩者都是平均 $O(1)$。
- **作業系統核心**：行程、計時器與空閒記憶體常以串列串起，因為物件本身已存在，只需嵌入指標。
- **無鎖資料結構**：改動集中在一個指標，適合用原子的比較並交換指令完成。

## 種類

| 種類 | 多了什麼 | 好處 |
| --- | --- | --- |
| 單向 | — | 最省空間 |
| 雙向 | 指向前一個 | 拿到節點就能刪除，可以倒著走 |
| 環狀 | 尾端指回開頭 | 適合輪流處理 |
