---
id: cpu-scheduling
slug: cpu-scheduling
title: "CPU 排程"
englishTitle: "CPU Scheduling"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/process]
tags: ["輪轉","等待時間","回應時間","公平"]
difficulty: intermediate
summary: "比較先到先服務、最短工作優先與輪轉，看清楚「平均等待最短」與「反應快」為什麼難以兼得。"
coreIdea: "處理器只有幾個，想用的工作很多；排程就是決定下一個輪到誰、可以用多久。"
cover: { motif: gears, palette: mustard }
metadata:
  constraints: ["工作需要多久通常無法事先知道","沒有一種方法在所有指標上都最好"]
  applications: ["桌面與手機作業系統","伺服器的請求排程","即時控制系統","叢集工作排程"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: process-and-thread, note: "先理解就緒、執行與等待三種狀態" }
  - { type: prerequisite, targetId: queue, note: "輪轉就是一條循環的佇列" }
  - { type: related, targetId: binary-heap, note: "依優先順序挑選下一個工作" }
  - { type: related, targetId: synchronization, note: "持有鎖的工作若排不到，會拖住更重要的工作" }
  - { type: used-by, targetId: linux-cfs, note: "Linux 6.5 以前的公平排程器" }
  - { type: used-by, targetId: linux-scheduler, note: "Linux 實際使用的 EEVDF 排程器" }
references:
  - { title: "Scheduling Algorithms for Multiprogramming in a Hard-Real-Time Environment", authors: "C. L. Liu, James W. Layland", year: 1973, source: "Journal of the ACM 20(1), 46–61", url: "https://doi.org/10.1145/321738.321743", verified: true }
  - { title: "An Experimental Time-Sharing System", authors: "Fernando J. Corbató, Marjorie Merwin-Daggett, Robert C. Daley", year: 1962, source: "AIEE-IRE '62 (Spring), 335", url: "https://doi.org/10.1145/1460833.1460871", verified: true }
  - { title: "EEVDF Scheduler", authors: "The Linux Kernel documentation", year: 2025, source: "kernel.org", url: "https://docs.kernel.org/scheduler/sched-eevdf.html", verified: true }
  - { title: "Operating Systems: Three Easy Pieces", authors: "Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau", year: 2018, source: "Arpaci-Dusseau Books", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", verified: true }
visualization: { pluginId: cpu-scheduling, chapterId: how-it-works }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

就緒的工作有很多，處理器只有幾個。排程器決定**下一個執行誰**，以及**執行多久之後要換人**。

## 三種基本方法

| 方法 | 規則 | 特色 |
| --- | --- | --- |
| 先到先服務 FCFS | 依到達順序，做完才換 | 簡單，但短工作可能被長工作卡住 |
| 最短工作優先 SJF | 挑最短的先做 | 平均等待最短，但要先知道長度 |
| 輪轉 RR | 每次最多執行一個時間片，然後排到隊伍後面 | 反應快，切換較多 |

## 簡單範例

三個工作：P1（時間 0 到達，需 5）、P2（1 到達，需 3）、P3（2 到達，需 1）。

```mermaid
gantt
  dateFormat X
  axisFormat %s
  section FCFS
  P1 :0, 5
  P2 :5, 8
  P3 :8, 9
  section RR (q=2)
  P1 :0, 2
  P2 :2, 4
  P3 :4, 5
  P1 :5, 7
  P2 :7, 8
  P1 :8, 9
```

FCFS 讓只需 1 單位的 P3 等了 6 單位。輪轉（時間片 2）讓它在時間 5 就完成。

# 建立直覺 {#intuition level=2}

## 生活化比喻

超市只有一個結帳台。你只買一瓶水，前面的人推著滿滿一車：

- 先到先服務：公平，但你會等很久。
- 讓東西少的先結：大家平均等得最短，但那位推滿車的人，若一直有人只買一瓶水，就永遠輪不到，這稱為**飢餓**。
- 每人先結 5 件就換下一位：沒有人等太久才開始，但收銀員一直在換人，總時間變長。

## 要最佳化什麼？

| 指標 | 意思 | 誰在乎 |
| --- | --- | --- |
| 周轉時間 | 從到達到完成 | 批次運算 |
| 等待時間 | 在就緒隊伍裡的總時間 | 批次運算 |
| 回應時間 | 從到達到**第一次**執行 | 互動程式 |
| 公平性 | 每個工作分到的比例 | 多使用者 |

選擇排程法，其實就是選擇最在乎哪一個指標。

# 運作原理 {#how-it-works level=3}

## 輪轉的步驟

1. 新到的工作排到佇列尾端。
2. 取出最前面的，最多執行一個時間片 $q$。
3. 做完就離開；沒做完就排回尾端。

## 逐步範例（q = 2）

| 時間 | 執行 | 之後的佇列 |
| :-: | :-: | --- |
| 0–2 | P1（剩 3） | P2、P3、P1 |
| 2–4 | P2（剩 1） | P3、P1、P2 |
| 4–5 | P3 完成 | P1、P2 |
| 5–7 | P1（剩 1） | P2、P1 |
| 7–8 | P2 完成 | P1 |
| 8–9 | P1 完成 | （空） |

這裡約定：同一時刻，新到的工作排在剛被換下的工作前面。

## 比較

| 方法 | 平均等待 | 平均回應 |
| --- | :-: | :-: |
| FCFS | 3.33 | 3.33 |
| SJF（不可中斷） | 2.67 | 2.67 |
| RR，$q = 2$ | 3.33 | 1.00 |

下方的互動示範可以輸入自己的工作並切換方法。

# 深入分析 {#deep-dive level=4}

## 為什麼最短優先的平均等待最短？

假設所有工作同時到達。用**交換論證**：若某個順序中，長工作 $a$ 緊接在短工作 $b$ 前面（$a > b$），把兩者對調：

- $b$ 的等待減少 $a$，$a$ 的等待增加 $b$。
- 總等待改變 $b - a < 0$，變短了。其他工作不受影響。

所以只要還有「長在短前」的相鄰組合，就能再改善；無法改善時，就是由短到長排列。若工作陸續到達，則需要可中斷的版本：每次都選**剩餘時間**最短的。

## 時間片該多長？

- 太長：輪轉退化成先到先服務。
- 太短：大部分時間都在切換。若切換要 $s$，浪費的比例約為 $\frac{s}{q + s}$。

常見的原則是讓時間片遠大於切換成本，但短到使用者感覺不到停頓。

## 不知道長度怎麼辦？

**多層回饋佇列**從行為推測：新工作放在最高優先層；用完整個時間片的，看來是長時間計算，就往下降一層；常常主動等待輸入的，看來是互動程式，就留在上層。再定期把所有工作提回最高層，避免飢餓。

## 現代 Linux

Linux 長年使用 [[linux-cfs|CFS]]，追求每個工作分到公平的時間比例。自 6.6 版起逐步改用 [[linux-scheduler|EEVDF]]，同樣以公平為基礎，並讓需要較短時間片的工作能更早執行。

# 程式實作 {#implementation level=5}

## 三種方法的模擬

工作以 `(到達時間, 需要時間)` 表示，回傳每個工作的完成時間：

```python
from collections import deque

def run_to_completion(jobs, pick):
    """每次以 pick 從就緒的工作中選一個，做完才換"""
    done, t, left = [0] * len(jobs), 0, set(range(len(jobs)))
    while left:
        ready = [i for i in left if jobs[i][0] <= t]
        if not ready:
            t = min(jobs[i][0] for i in left)    # 閒置到下一個工作到達
            continue
        i = min(ready, key=lambda i: (pick(jobs[i]), i))
        t += jobs[i][1]
        done[i] = t
        left.remove(i)
    return done

def fcfs(jobs):
    return run_to_completion(jobs, lambda job: job[0])

def sjf(jobs):
    return run_to_completion(jobs, lambda job: job[1])

def round_robin(jobs, q):
    left = [burst for _, burst in jobs]
    done, t = [0] * len(jobs), 0
    coming = deque(sorted(range(len(jobs)), key=lambda i: (jobs[i][0], i)))
    ready = deque()
    while coming or ready:
        if not ready:
            t = max(t, jobs[coming[0]][0])
        while coming and jobs[coming[0]][0] <= t:
            ready.append(coming.popleft())
        i = ready.popleft()
        run = min(q, left[i])
        t += run
        left[i] -= run
        while coming and jobs[coming[0]][0] <= t:
            ready.append(coming.popleft())       # 新到的先排
        if left[i]:
            ready.append(i)
        else:
            done[i] = t
    return done
```

```javascript
// 每次以 pick 從就緒的工作中選一個，做完才換
function runToCompletion(jobs, pick) {
  const done = new Array(jobs.length).fill(0)
  const left = new Set(jobs.keys())
  let t = 0
  while (left.size) {
    const ready = [...left].filter((i) => jobs[i][0] <= t)
    if (!ready.length) {
      t = Math.min(...[...left].map((i) => jobs[i][0]))   // 閒置到下一個工作到達
      continue
    }
    const i = ready.sort((a, b) => pick(jobs[a]) - pick(jobs[b]) || a - b)[0]
    t += jobs[i][1]
    done[i] = t
    left.delete(i)
  }
  return done
}

const fcfs = (jobs) => runToCompletion(jobs, ([arrival]) => arrival)
const sjf = (jobs) => runToCompletion(jobs, ([, burst]) => burst)

function roundRobin(jobs, q) {
  const left = jobs.map(([, burst]) => burst)
  const done = new Array(jobs.length).fill(0)
  const coming = [...jobs.keys()].sort((a, b) => jobs[a][0] - jobs[b][0] || a - b)
  const ready = []
  let t = 0
  const arrive = () => { while (coming.length && jobs[coming[0]][0] <= t) ready.push(coming.shift()) }
  while (coming.length || ready.length) {
    if (!ready.length) t = Math.max(t, jobs[coming[0]][0])
    arrive()
    const i = ready.shift()
    const run = Math.min(q, left[i])
    t += run
    left[i] -= run
    arrive()                         // 新到的先排
    if (left[i]) ready.push(i)
    else done[i] = t
  }
  return done
}
```

等待時間 = 完成時間 − 到達時間 − 需要時間。

## 常見錯誤

1. **沒有處理閒置。** 沒有工作就緒時，時間要直接跳到下一個到達的時刻。
2. **只看平均值。** 平均很好的方法，可能讓某個工作永遠等不到。
3. **把等待與回應混為一談。** 輪轉的平均等待未必較短，它改善的是回應。

# 延伸學習 {#beyond level=6}

## 即時系統

控制煞車或播放聲音時，重點不是平均，而是**絕不錯過期限**。Liu 與 Layland 在 1973 年證明：對期限等於週期的獨立週期性工作，在單一處理器上，只要總使用率不超過 100%，「最早期限優先」就能滿足所有期限。

## 同樣的想法，不同的地方

- 印表機、網路封包與雲端叢集，都要決定下一個服務誰。
- 磁碟排程還要考慮磁頭移動的距離。

## 接下來可以讀什麼？

- 被換下時若正握著鎖，會發生什麼事：[[synchronization|同步]]。
- 依優先順序取出工作的資料結構：[[binary-heap|二元堆積]]。
