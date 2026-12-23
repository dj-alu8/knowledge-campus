---
id: synchronization
slug: synchronization
title: "同步：互斥鎖與號誌"
englishTitle: "Synchronization: Locks and Semaphores"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/process]
tags: ["競爭條件","臨界區","互斥鎖","條件變數"]
difficulty: intermediate
summary: "多個執行緒交錯執行時，看似一行的程式其實分成好幾步。鎖、號誌與條件變數讓這些步驟不會彼此打斷。"
coreIdea: "共用的資料一次只讓一個人改，否則結果取決於誰剛好先到。"
cover: { motif: gears, palette: plum }
metadata:
  constraints: ["鎖會讓其他執行緒等待，降低平行度","使用不當會造成死結或飢餓"]
  applications: ["銀行帳戶更新","生產者與消費者佇列","資料庫交易","執行緒安全的容器"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: process-and-thread, note: "執行緒共用記憶體，才需要協調" }
  - { type: related, targetId: deadlock, note: "多個鎖互相等待時會卡死" }
  - { type: related, targetId: queue, note: "生產者與消費者以有上限的佇列合作" }
  - { type: used-by, targetId: linux-locking, note: "核心中的自旋鎖、互斥鎖與它們的取捨" }
  - { type: used-by, targetId: linux-rcu, note: "讓讀取者幾乎不付代價的作法" }
references:
  - { title: "Solution of a Problem in Concurrent Programming Control", authors: "Edsger W. Dijkstra", year: 1965, source: "Communications of the ACM 8(9), 569", url: "https://doi.org/10.1145/365559.365617", verified: true }
  - { title: "Monitors: An Operating System Structuring Concept", authors: "C. A. R. Hoare", year: 1974, source: "Communications of the ACM 17(10), 549–557", url: "https://doi.org/10.1145/355620.361161", verified: true }
  - { title: "Operating Systems: Three Easy Pieces", authors: "Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau", year: 2018, source: "Arpaci-Dusseau Books", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼問題？

兩個執行緒各執行一次 `count = count + 1`，從 0 開始，結果可能是 1。因為這一行其實是三步：

1. 從記憶體讀出 `count`。
2. 加 1。
3. 寫回記憶體。

```mermaid
sequenceDiagram
  participant A as 執行緒 A
  participant M as count = 0
  participant B as 執行緒 B
  A->>M: 讀到 0
  B->>M: 讀到 0
  A->>M: 寫入 1
  B->>M: 寫入 1
  Note over M: 加了兩次，結果是 1
```

兩人都讀到 0，都寫回 1，一次更新就消失了。結果取決於執行的先後，稱為**競爭條件**。

## 怎麼解決？

把這三步包成**臨界區**，用**互斥鎖**保證一次只有一個執行緒在裡面：

```text
lock(m)
count ← count + 1
unlock(m)
```

## 三種工具

| 工具 | 用途 |
| --- | --- |
| 互斥鎖 | 一次只讓一個進入 |
| 號誌 | 最多讓 $n$ 個同時進入，或通知「有東西了」 |
| 條件變數 | 等到某個條件成立再繼續 |

# 建立直覺 {#intuition level=2}

## 生活化比喻

你和室友共用一個冰箱。你發現沒牛奶，出門去買；室友同時也發現沒有，也出門去買。結果有兩瓶。問題不在於誰粗心，而在於「檢查」與「行動」之間有空隙。

解法是出門前在冰箱上貼一張紙條「我去買牛奶了」。但貼紙條本身也可能兩人同時做，所以真正可靠的鎖需要硬體幫忙：**一個不可分割的動作**，同時完成檢查與標記。

## 為什麼測試很難發現？

執行緒大多時候不會剛好在那三步之間交錯，可能跑一百萬次才錯一次，加上除錯訊息之後反而不再出現。因此不能靠「測了沒事」，必須從設計上保證。

# 運作原理 {#how-it-works level=3}

## 鎖如何做出來？

硬體提供原子指令，例如「比較並交換」：若記憶體的值等於預期值就換成新值，整個過程不會被打斷。最簡單的鎖就是反覆嘗試：

```text
lock(m):
    while not compare_and_swap(m, 0, 1):
        pause()
unlock(m):
    m ← 0
```

一直空轉的稱為**自旋鎖**，適合極短的等待。一般的互斥鎖在搶不到時會請核心讓自己睡著，等鎖釋放再被叫醒，因此不浪費處理器。

## 號誌

號誌是一個計數器，加上兩個操作：

- `wait`：若計數大於 0 就減 1 並通過，否則睡著等待。
- `signal`：加 1，若有人在等就叫醒一個。

## 生產者與消費者

有上限的佇列需要三件事：佇列一次只有一人修改、滿了生產者要等、空了消費者要等。

```text
put(x):                              take():
    lock(m)                              lock(m)
    while full:  wait(not_full, m)       while empty: wait(not_empty, m)
    enqueue(x)                           x ← dequeue()
    signal(not_empty)                    signal(not_full)
    unlock(m)                            unlock(m); return x
```

`wait` 會**同時**放開鎖並睡著，醒來時再重新取得鎖。

# 深入分析 {#deep-dive level=4}

## 臨界區的三個要求

1. **互斥**：同一時間最多一個在裡面。
2. **前進**：裡面沒人時，想進去的人終究有一個能進去。
3. **有限等待**：不會有人被無限期插隊。

## 為什麼用 while 而不是 if？

從 `wait` 醒來時，條件**不一定**仍成立：

- 醒來到重新取得鎖之間，別人可能先一步把東西拿走。
- 許多系統允許沒有人通知也醒來，稱為虛假喚醒。

所以醒來後必須再檢查一次。

## 鎖要多大？

| | 一把大鎖 | 很多小鎖 |
| --- | --- | --- |
| 正確性 | 容易確認 | 容易出錯，可能[[deadlock|死結]] |
| 平行度 | 低 | 高 |

建議先用一把鎖做對，量測後確定它是瓶頸再拆開。

## 優先權反轉

低優先的 L 拿著鎖，高優先的 H 在等它，此時中優先的 M 不斷執行，L 永遠排不到，H 也跟著卡住。1997 年火星探測器 Pathfinder 就遇過這個問題。常見解法是**優先權繼承**：L 持有鎖的期間，暫時借用 H 的優先權。

# 程式實作 {#implementation level=5}

## 列出所有交錯的結果

與其碰運氣執行，不如把兩個執行緒的**每一種**交錯都試一遍，看看 `count` 可能是多少：

```python
def outcomes(steps_a, steps_b):
    """嘗試所有交錯，回傳 count 可能的最終值"""
    results = set()
    def go(i, j, count, reg_a, reg_b):
        if i == len(steps_a) and j == len(steps_b):
            results.add(count)
        if i < len(steps_a):
            go(i + 1, j, *run(steps_a[i], count, reg_a), reg_b)
        if j < len(steps_b):
            c, r = run(steps_b[j], count, reg_b)
            go(i, j + 1, c, reg_a, r)
    go(0, 0, 0, 0, 0)
    return sorted(results)

def run(step, count, reg):
    """執行一個不可分割的步驟，回傳 (count, 暫存器)"""
    if step == 'load':
        return count, count
    if step == 'add':
        return count, reg + 1
    if step == 'store':
        return reg, reg
    return count + 1, reg            # 'all'：在鎖的保護下一次做完
```

```javascript
// 執行一個不可分割的步驟，回傳 [count, 暫存器]
function run(step, count, reg) {
  if (step === 'load') return [count, count]
  if (step === 'add') return [count, reg + 1]
  if (step === 'store') return [reg, reg]
  return [count + 1, reg]            // 'all'：在鎖的保護下一次做完
}

// 嘗試所有交錯，回傳 count 可能的最終值
function outcomes(stepsA, stepsB) {
  const results = new Set()
  const go = (i, j, count, regA, regB) => {
    if (i === stepsA.length && j === stepsB.length) results.add(count)
    if (i < stepsA.length) {
      const [c, r] = run(stepsA[i], count, regA)
      go(i + 1, j, c, r, regB)
    }
    if (j < stepsB.length) {
      const [c, r] = run(stepsB[j], count, regB)
      go(i, j + 1, c, regA, r)
    }
  }
  go(0, 0, 0, 0, 0)
  return [...results].sort((a, b) => a - b)
}
```

沒有鎖時，結果可能是 1 或 2；把整段當成不可分割，就只剩 2。

## 常見錯誤

1. **只在寫入時上鎖，讀取時不上鎖。** 可能讀到改到一半的資料。
2. **中途返回或丟出例外而沒有解鎖。** 使用語言提供的 `with`、`finally` 或自動釋放的物件。
3. **拿著鎖去做網路或磁碟操作。** 所有人都得陪著等。
4. **以為 `count += 1` 是一個步驟。** 在大多數語言中並不是。

# 延伸學習 {#beyond level=6}

## 少用鎖的方法

- **不要共用**：每個執行緒處理自己的資料，最後再合併。
- **不要修改**：不可變的資料可以安心共用。
- **傳遞訊息**：以佇列把資料交出去，交出後就不再碰它。
- **原子變數**：單一計數器用硬體的原子加法即可。

## 比較

| 工具 | 適合 | 注意 |
| --- | --- | --- |
| 自旋鎖 | 極短的臨界區，多核心 | 等待時占用處理器 |
| 互斥鎖 | 一般情況 | 睡眠與喚醒有成本 |
| 讀寫鎖 | 讀遠多於寫 | 寫入者可能飢餓 |
| 號誌 | 限制同時使用的數量 | 容易漏掉 signal |
