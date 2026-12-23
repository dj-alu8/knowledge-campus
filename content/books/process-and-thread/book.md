---
id: process-and-thread
slug: process-and-thread
title: "行程與執行緒"
englishTitle: "Processes and Threads"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/process]
tags: ["行程","執行緒","上下文切換"]
difficulty: beginner
summary: "作業系統用行程隔開不同程式，用執行緒讓同一個程式同時做幾件事，並靠快速切換讓少數處理器服務很多工作。"
coreIdea: "行程是一份正在執行的程式與它專屬的資源；執行緒是其中一條執行的路線。"
cover: { motif: gears, palette: sky }
metadata:
  constraints: ["行程之間不能直接讀寫彼此的記憶體","執行緒共用記憶體，必須自行協調"]
  applications: ["瀏覽器以多個行程隔離網頁","伺服器同時處理多個連線","介面執行緒與背景工作分開"]
  implementations: [python, javascript]
relationships:
  - { type: used-by, targetId: cpu-scheduling, note: "決定下一個輪到誰執行" }
  - { type: used-by, targetId: synchronization, note: "執行緒共用資料時需要協調" }
  - { type: related, targetId: virtual-memory, note: "讓每個行程以為自己獨占記憶體" }
  - { type: related, targetId: stack, note: "每個執行緒都有自己的呼叫堆疊" }
  - { type: used-by, targetId: linux-process, note: "Linux 如何以 task_struct 與 clone 實作行程與執行緒" }
references:
  - { title: "The UNIX Time-Sharing System", authors: "Dennis M. Ritchie, Ken Thompson", year: 1974, source: "Communications of the ACM 17(7), 365–375", url: "https://doi.org/10.1145/361011.361061", verified: true }
  - { title: "Operating Systems: Three Easy Pieces", authors: "Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau", year: 2018, source: "Arpaci-Dusseau Books", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

**程式**是放在磁碟上的一份檔案。**行程**是它執行起來之後的樣子：有自己的記憶體、開啟的檔案、目前執行到哪裡。同一個程式開兩次，就是兩個行程。

**執行緒**是行程裡的一條執行路線。一個行程至少有一條，也可以有很多條同時進行。

## 共用什麼？

| 項目 | 同一行程的執行緒 | 不同行程 |
| --- | :-: | :-: |
| 程式碼與全域資料 | 共用 | 各自獨立 |
| 堆積（動態配置的記憶體） | 共用 | 各自獨立 |
| 開啟的檔案 | 共用 | 預設獨立 |
| 堆疊與暫存器 | 各自獨立 | 各自獨立 |

## 為什麼需要兩種？

行程提供**隔離**：一個當掉，其他不受影響。執行緒提供**便宜的合作**：共用記憶體，不必傳送資料。

# 建立直覺 {#intuition level=2}

## 生活化比喻

每個行程是一間獨立的廚房，有自己的爐具與食材。執行緒是廚房裡的廚師。同一間廚房的廚師可以直接拿檯面上的食材，合作很快，但也可能搶同一把刀。不同廚房互不干擾，但要分享食材就得派人送過去。

## 只有一顆處理器，怎麼同時做很多事？

答案是**輪流**。每個工作執行幾毫秒就換下一個，換得夠快，人就覺得是同時進行。

這叫**並行**（concurrency）。如果有多顆核心，真的在同一瞬間執行，則稱為**平行**（parallelism）。前者是安排工作的方式，後者是硬體的能力。

# 運作原理 {#how-it-works level=3}

## 行程的狀態

```mermaid
stateDiagram-v2
  state "就緒" as R
  state "執行中" as X
  state "等待" as W
  [*] --> R
  R --> X: 被選中
  X --> R: 時間用完
  X --> W: 等待輸入輸出
  W --> R: 資料到了
  X --> [*]: 結束
```

- **就緒**：可以執行，只是還沒輪到。
- **執行中**：正在使用處理器。
- **等待**：在等磁碟、網路或鍵盤，給它處理器也沒用。

## 上下文切換

從行程 A 換到 B 時，核心會：

1. 把 A 的暫存器與程式計數器存進 A 的控制區塊。
2. 挑出 B（這是[[cpu-scheduling|排程]]的工作）。
3. 若是不同行程，切換到 B 的記憶體對應表。
4. 載入 B 的暫存器，從它上次停下的地方繼續。

A 完全不會察覺自己曾被暫停。

## 如何產生新行程？

在 UNIX 系統，`fork` 複製出一個幾乎相同的子行程，再由 `exec` 換成新的程式。複製聽起來很貴，但實際上先共用同一份記憶體，等到有人寫入才真的複製那一頁，稱為**寫入時複製**。

# 深入分析 {#deep-dive level=4}

## 切換的代價在哪裡？

存取暫存器本身很快，真正的代價常在後面：

- 換了記憶體對應表後，位址轉換的快取可能要重新填。
- 處理器快取裡都是上一個工作的資料，新工作一開始會頻繁等待記憶體。

所以同一行程內切換執行緒，通常比切換行程便宜。

## 執行緒越多越好嗎？

不是。計算密集的工作，執行緒數超過核心數後只會增加切換。經常等待輸入輸出的工作，則可以多開一些，因為大多數都在睡覺。每條執行緒還要占用自己的堆疊空間，上萬條連線時，常改用事件迴圈，由少數執行緒輪流處理。

## 能加速多少？

若工作中有比例 $p$ 可以平行化，使用 $n$ 個核心的加速上限為

$$
S = \frac{1}{(1 - p) + p / n}
$$

這是 Amdahl 定律。$p = 0.9$ 時，核心再多也不會超過 10 倍，因為剩下的 10% 永遠要依序做完。

# 程式實作 {#implementation level=5}

## 用產生器模擬上下文切換

真正的切換由核心與硬體完成。不過產生器同樣能「停在中間、保留狀態、之後繼續」，很適合用來看清楚輪流執行的樣子：

```python
from collections import deque

def task(name, steps, log):
    for i in range(1, steps + 1):
        log.append(f'{name}{i}')
        yield                        # 讓出處理器，狀態留在產生器裡

def run_all(jobs):
    """輪流執行到全部結束，回傳執行紀錄"""
    log = []
    ready = deque(task(name, steps, log) for name, steps in jobs)
    while ready:
        current = ready.popleft()
        try:
            next(current)            # 載入狀態並繼續執行
            ready.append(current)    # 還沒做完，回到隊伍尾端
        except StopIteration:
            pass
    return log
```

```javascript
function* task(name, steps, log) {
  for (let i = 1; i <= steps; i++) {
    log.push(name + i)
    yield                            // 讓出處理器，狀態留在產生器裡
  }
}

// 輪流執行到全部結束，回傳執行紀錄
function runAll(jobs) {
  const log = []
  const ready = jobs.map(([name, steps]) => task(name, steps, log))
  while (ready.length) {
    const current = ready.shift()
    if (!current.next().done) ready.push(current)   // 還沒做完，回到隊伍尾端
  }
  return log
}
```

`yield` 相當於主動讓出處理器，產生器物件則保存了工作的狀態，扮演控制區塊的角色。

## 常見錯誤

1. **以為執行緒會依建立順序執行。** 順序由排程器決定，每次都可能不同。
2. **在介面執行緒做耗時工作。** 畫面會停住。
3. **忘記等待子行程或執行緒結束。**

# 延伸學習 {#beyond level=6}

## 該選哪一種？

| 需求 | 適合 |
| --- | --- |
| 一部分當掉不能影響其他部分 | 多行程 |
| 執行不信任的程式碼 | 多行程，再加上權限限制 |
| 大量共用資料、頻繁溝通 | 多執行緒 |
| 很多連線但大多在等待 | 事件迴圈或非同步 |

## 接下來可以讀什麼？

- 誰先執行：[[cpu-scheduling|CPU 排程]]。
- 共用資料會出什麼問題：[[synchronization|同步]]。
- 互相等待而卡死：[[deadlock|死結]]。
