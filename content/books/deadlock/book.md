---
id: deadlock
slug: deadlock
title: "死結"
englishTitle: "Deadlock"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/process]
tags: ["循環等待","資源配置","銀行家演算法"]
difficulty: intermediate
summary: "四個條件同時成立才會發生死結；只要破壞其中一個就能預防，最常用的是規定取得鎖的順序。"
coreIdea: "每個人都握著別人要的東西，又等著別人手上的東西，於是誰也動不了。"
cover: { motif: graph/network, palette: terracotta }
metadata:
  constraints: ["銀行家演算法必須事先知道每個行程的最大需求","偵測之後仍要決定犧牲誰"]
  applications: ["多執行緒程式的鎖順序","資料庫交易的死結偵測","作業系統的資源配置"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: synchronization, note: "先理解鎖的用途" }
  - { type: related, targetId: dfs, note: "在等待圖上找環，就能偵測死結" }
  - { type: related, targetId: graph, note: "誰等誰可以畫成有向圖" }
references:
  - { title: "System Deadlocks", authors: "E. G. Coffman, M. Elphick, A. Shoshani", year: 1971, source: "ACM Computing Surveys 3(2), 67–78", url: "https://doi.org/10.1145/356586.356588", verified: true }
  - { title: "Prevention of System Deadlocks", authors: "A. N. Habermann", year: 1969, source: "Communications of the ACM 12(7), 373", url: "https://doi.org/10.1145/363156.363160", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

執行緒 1 拿著鎖 A，想要鎖 B；執行緒 2 拿著鎖 B，想要鎖 A。兩邊都不放手，於是永遠等下去。

```mermaid
flowchart LR
  T1(["執行緒 1"]) -->|等待| B["鎖 B"]
  B -->|被持有| T2(["執行緒 2"])
  T2 -->|等待| A["鎖 A"]
  A -->|被持有| T1
```

## 四個必要條件

死結發生時，下列四項**一定同時成立**：

| 條件 | 意思 |
| --- | --- |
| 互斥 | 資源一次只能給一個人 |
| 持有並等待 | 拿著一些，同時又等別的 |
| 不可搶奪 | 不能強行拿走別人的 |
| 循環等待 | 等待關係形成一個圈 |

所以只要讓其中一項不可能成立，死結就不會發生。

## 最實用的一招

替所有的鎖排一個固定順序，每個人都**由小到大**取得，循環就不可能出現。

# 建立直覺 {#intuition level=2}

## 生活化比喻

四輛車同時開到十字路口，每輛都往前擠到路口中央，擋住右邊的車。每個人都在等前面的車離開，而前面的車也在等。沒有人做錯單一的動作，但整體卡死了。

## 哲學家用餐問題

五位哲學家圍坐圓桌，每兩人之間有一支筷子，要同時拿到左右兩支才能吃飯。如果每個人都先拿左手邊的，五支筷子全被拿走，每個人都在等右邊那支，永遠沒人能吃。

三種解法各自破壞一個條件：

- 筷子編號，一律先拿號碼小的：破壞**循環等待**。
- 必須一次拿到兩支，否則一支都不拿：破壞**持有並等待**。
- 等太久就放下手上的，稍後再試：破壞**不可搶奪**。

# 運作原理 {#how-it-works level=3}

## 四種對策

| 對策 | 做法 | 例子 |
| --- | --- | --- |
| 預防 | 從設計上讓某個條件不成立 | 固定的鎖順序 |
| 避免 | 每次配置前先確認之後仍安全 | 銀行家演算法 |
| 偵測與復原 | 允許發生，定期找環再打破 | 資料庫中止其中一筆交易 |
| 忽略 | 太少見，發生時重新啟動 | 許多一般用途的系統 |

## 偵測：等待圖

每個行程是一個節點，「P 等待 Q 手上的資源」畫一條 P → Q。每種資源只有一份時，**有環就是死結**，用[[dfs|深度優先搜尋]]即可找到。

## 避免：銀行家演算法

每個行程先聲明最大需求。系統收到請求時，先假裝答應，再檢查是否存在一個順序，讓每個行程都能拿到所需、做完並歸還。存在則稱為**安全狀態**，可以配置；否則先讓它等。

三種資源，目前剩下 (3, 3, 2)：

| 行程 | 已持有 | 最大需求 | 還需要 |
| :-: | :-: | :-: | :-: |
| P0 | 0 1 0 | 7 5 3 | 7 4 3 |
| P1 | 2 0 0 | 3 2 2 | 1 2 2 |
| P2 | 3 0 2 | 9 0 2 | 6 0 0 |
| P3 | 2 1 1 | 2 2 2 | 0 1 1 |
| P4 | 0 0 2 | 4 3 3 | 4 3 1 |

先滿足 P1，它歸還後剩 (5, 3, 2)；接著 P3、P4、P0、P2 都能依序完成，所以是安全的。

# 深入分析 {#deep-dive level=4}

## 固定順序為什麼有效？

假設每把鎖都有編號，而且每個人只會等待**比手上所有鎖編號更大**的鎖。若真的形成循環 $P_1 \to P_2 \to \dots \to P_k \to P_1$，設 $P_i$ 正在等待編號 $r_i$ 的鎖。因為 $P_{i+1}$ 持有 $r_i$，又在等 $r_{i+1}$，所以 $r_i < r_{i+1}$。繞一圈得到

$$
r_1 < r_2 < \dots < r_k < r_1
$$

矛盾，所以循環不可能存在。

## 貪婪地找安全順序，會不會找錯？

不會。行程完成後只會**歸還**資源，剩餘量不會變少。因此現在能完成的行程，晚一點也一定還能完成，先選誰都不會讓原本存在的安全順序消失。

## 不安全不等於死結

不安全只代表「若大家都要求到最大值，可能會卡住」。實際上行程可能用不到那麼多。銀行家演算法因此偏保守，再加上必須預知最大需求，一般作業系統很少採用，它的價值主要在於說明「安全」的概念。

## 相似但不同的狀況

- **活結**：大家都在動、都在禮讓，但沒有進展，像兩人在走廊往同一邊閃。
- **飢餓**：整體有進展，但某一個永遠輪不到。

# 程式實作 {#implementation level=5}

## 偵測與避免

```python
def find_cycle(waits_for):
    """在等待圖中找一個環；沒有則回傳空清單"""
    state, path = {}, []
    def visit(p):
        state[p] = 'open'
        path.append(p)
        for q in waits_for.get(p, []):
            if state.get(q) == 'open':
                return path[path.index(q):]
            if q not in state:
                found = visit(q)
                if found:
                    return found
        state[p] = 'done'
        path.pop()
        return []
    for p in waits_for:
        if p not in state:
            found = visit(p)
            if found:
                return found
    return []

def safe_order(available, held, maximum):
    """回傳一個安全的完成順序；不安全則回傳 None"""
    free, order, left = list(available), [], list(range(len(held)))
    while left:
        progress = False
        for p in list(left):
            if all(m - h <= f for m, h, f in zip(maximum[p], held[p], free)):
                free = [f + h for f, h in zip(free, held[p])]   # 做完後歸還
                order.append(p)
                left.remove(p)
                progress = True
        if not progress:
            return None
    return order
```

```javascript
// 在等待圖中找一個環；沒有則回傳空陣列
function findCycle(waitsFor) {
  const state = new Map()
  const path = []
  const visit = (p) => {
    state.set(p, 'open')
    path.push(p)
    for (const q of waitsFor[p] ?? []) {
      if (state.get(q) === 'open') return path.slice(path.indexOf(q))
      if (!state.has(q)) {
        const found = visit(q)
        if (found.length) return found
      }
    }
    state.set(p, 'done')
    path.pop()
    return []
  }
  for (const p of Object.keys(waitsFor)) {
    if (state.has(p)) continue
    const found = visit(p)
    if (found.length) return found
  }
  return []
}

// 回傳一個安全的完成順序；不安全則回傳 null
function safeOrder(available, held, maximum) {
  let free = [...available]
  const order = []
  const left = new Set(held.keys())
  while (left.size) {
    let progress = false
    for (const p of [...left]) {
      if (!maximum[p].every((m, r) => m - held[p][r] <= free[r])) continue
      free = free.map((f, r) => f + held[p][r])   // 做完後歸還
      order.push(p)
      left.delete(p)
      progress = true
    }
    if (!progress) return null
  }
  return order
}
```

## 常見錯誤

1. **兩個帳戶互相轉帳時，各自先鎖「轉出」的帳戶。** 兩筆方向相反的轉帳就會死結。改成先鎖編號小的帳戶。
2. **拿著鎖呼叫不熟悉的函式。** 它裡面可能又去拿別的鎖。
3. **以逾時解決，卻讓大家等一樣久再重試。** 可能一起醒來又一起卡住，應加入隨機的等待。

# 延伸學習 {#beyond level=6}

## 實務上怎麼做？

1. 盡量一次只拿一把鎖。
2. 需要多把時，寫下順序並在程式審查中檢查。
3. 使用能嘗試取得或同時取得多把鎖的函式，例如 C++ 的 `std::scoped_lock`。
4. 資料庫交易可能因死結被中止，程式要準備好**重試**。

## 接下來可以讀什麼？

- [[synchronization|同步]]：鎖與條件變數的基本用法。
- [[tarjan-scc|Tarjan SCC]]：一次找出圖中所有互相等待的群組。
