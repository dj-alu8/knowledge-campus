---
id: a-star-search
slug: a-star-search
title: "A* 搜尋"
englishTitle: "A* Search"
type: algorithm
collectionIds: [artificial-intelligence, algorithm]
categoryIds: [artificial-intelligence/search-reasoning, algorithm/shortest-path]
tags: ["啟發式","最短路徑","路徑規劃"]
difficulty: intermediate
summary: "在 Dijkstra 上加入「還剩多遠」的估計，讓搜尋朝目標前進。只要估計從不高估，找到的仍是最短路徑。"
coreIdea: "不只看已經走了多遠，也估計還剩多遠，優先探索總和最小的方向。"
cover: { motif: shortest-path/relax, palette: plum }
metadata:
  timeComplexity: { best: "O(d log d)", average: "O((V + E) log V)", worst: "O((V + E) log V)" }
  spaceComplexity: "O(V)"
  complexityAssumptions: "估計一致且使用二元堆積，d 為最短路徑的邊數；最好情況為估計完全準確、每點鄰居數固定且沒有平手"
  input: "圖、起點、終點，以及估計剩餘距離的函數"
  output: "最短路徑，或說明無法到達"
  constraints: ["必須有合適的估計函數","要記住所有走過的點，記憶體常先用完","邊的長度不可為負"]
  designParadigm: ["最佳優先搜尋","啟發式搜尋"]
  applications: ["遊戲角色尋路","機器人導航","拼圖與規劃問題"]
  implementations: [cpp, python, javascript]
relationships:
  - { type: improvement, targetId: dijkstra, note: "加入朝向目標的估計，估計為 0 時就是 Dijkstra" }
  - { type: prerequisite, targetId: graph, note: "在圖上尋找路徑" }
  - { type: related, targetId: binary-heap, note: "每次取出估計總長最小的點" }
  - { type: related, targetId: bfs, note: "每步長度相同且沒有估計時的做法" }
  - { type: related, targetId: great-circle, note: 在地圖上找路時常用的估計值 }
references:
  - { title: "A Formal Basis for the Heuristic Determination of Minimum Cost Paths", authors: "Peter E. Hart, Nils J. Nilsson, Bertram Raphael", year: 1968, source: "IEEE Transactions on Systems Science and Cybernetics 4(2), 100–107", url: "https://doi.org/10.1109/TSSC.1968.300136", verified: true }
visualization: { pluginId: a-star-search, chapterId: how-it-works }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

從 S 到 G，怎麼走最短？[[dijkstra|Dijkstra]] 會往四面八方均勻擴散，連反方向也不放過。A* 多用一項資訊：**估計**還剩多遠。它優先探索

$$
f(n) = g(n) + h(n)
$$

最小的點，其中 $g$ 是從起點走到這裡的實際距離，$h$ 是到終點的估計距離。

## 差多少？

9×5 的格子地圖，中間有一道牆（`#`），每次走一格：

```text
. . . . . . . . .
. . . . . # . . .
. S . . . # . G .
. . . . . # . . .
. . . . . . . . .
```

| 方法 | 路徑長 | 展開的格子 |
| --- | :-: | :-: |
| Dijkstra（$h = 0$） | 10 | 40 |
| A*（曼哈頓距離） | 10 | **19** |

答案一樣短，工作量不到一半。把牆拿掉，A* 只展開 7 格，Dijkstra 仍要 32 格。展開的數量會受平手時的選擇順序影響。

# 建立直覺 {#intuition level=2}

## 生活化比喻

你在陌生城市想走到遠方的高塔。Dijkstra 像是把每條街都依距離由近到遠走一遍，直到碰到高塔。A* 則抬頭看塔在哪個方向，先試朝著它的路。遇到死巷才退回來考慮別條。

塔的直線距離就是估計。路不可能比直線更短，所以這個估計**只會太樂觀，不會太悲觀**，這正是它不會錯過最短路徑的原因。

## 只看估計行不行？

若只選 $h$ 最小的（稱為貪婪最佳優先），會很快衝向目標，但可能走進彎路而得不到最短路徑。加上 $g$ 才會記得「已經走了多少」。

# 運作原理 {#how-it-works level=3}

## 步驟

```text
open ← {start}, g[start] ← 0
while open is not empty:
    n ← node in open with the smallest g + h
    if n is the goal: return the path
    remove n from open
    for each neighbor m of n:
        if g[n] + length(n, m) < g[m]:
            g[m] ← g[n] + length(n, m)
            parent[m] ← n
            add m to open
```

## 逐步範例

邊：S–A 1、S–B 4、A–B 2、A–G 12、B–G 5。估計：$h(S) = 7$、$h(A) = 6$、$h(B) = 5$、$h(G) = 0$。

| 展開 | 更新 | 待探索（$f$） |
| :-: | --- | --- |
| S | A：$g=1$，B：$g=4$ | A 7、B 9 |
| A | B 改為 $g=3$，G：$g=13$ | B 8、G 13 |
| B | G 改為 $g=8$ | G 8 |
| G | 到達 | |

最短路徑為 S → A → B → G，長度 8。注意 G 第一次出現時是 13，但要等它**被取出**才算確定。

## 常見的估計

| 移動方式 | 估計 |
| --- | --- |
| 上下左右 | 曼哈頓距離 $\lvert \Delta x \rvert + \lvert \Delta y \rvert$ |
| 任意方向 | 直線距離 |
| 八方向，斜走也算 1 步 | $\max(\lvert \Delta x \rvert, \lvert \Delta y \rvert)$ |

# 深入分析 {#deep-dive level=4}

## 為什麼保證最短？

若 $h$ 從不高估真實的剩餘距離，稱為**可採納**（admissible）。

假設終點以長度 $C$ 被取出，但真正最短是 $C^* < C$。此時最短路徑上必有某個點 $n$ 還在待探索清單中，而且 $g(n)$ 已經正確。於是

$$
f(n) = g(n) + h(n) \le g(n) + h^*(n) = C^* < C = f(G)
$$

應該先取出 $n$ 才對，矛盾。

## 一致性：每個點只展開一次

更強的條件是，對每條邊都有

$$
h(n) \le \text{length}(n, m) + h(m)
$$

稱為**一致**（consistent），類似三角不等式。這時沿路的 $f$ 不會下降，每個點第一次被取出時 $g$ 就是最短的，不必再次展開。曼哈頓距離與直線距離都滿足。

若只是可採納而不一致，仍能找到最短路徑，但必須允許重新打開已處理過的點。

## 估計越準越快

- $h = 0$：就是 Dijkstra。
- $h$ 越接近真實值，展開越少。
- $h$ 高估：可能更快，但不再保證最短。

把 $h$ 乘上 $w > 1$ 的**加權 A***，在 $h$ 可採納時，得到的路徑不會超過最短的 $w$ 倍，適合願意用一點長度換速度的情況。

# 程式實作 {#implementation level=5}

## 格子地圖

```cpp
#include <climits>
#include <cstdlib>
#include <functional>
#include <queue>
#include <string>
#include <tuple>
#include <utility>
#include <vector>

// 回傳 {最短路徑長度, 展開的格子數}；無法到達時長度為 -1
std::pair<int, int> grid_search(const std::vector<std::string>& grid, bool use_estimate = true) {
    const int rows = int(grid.size()), cols = int(grid[0].size());
    int start = 0, goal = 0;
    for (int p = 0; p < rows * cols; ++p) {
        if (grid[p / cols][p % cols] == 'S') start = p;
        if (grid[p / cols][p % cols] == 'G') goal = p;
    }
    auto h = [&](int p) {
        return use_estimate ? std::abs(p / cols - goal / cols) + std::abs(p % cols - goal % cols) : 0;
    };

    std::vector<int> g(rows * cols, INT_MAX);
    std::vector<bool> closed(rows * cols, false);
    using Entry = std::tuple<int, int, int>;       // (f, h, 格子)：平手時先取 h 較小的
    std::priority_queue<Entry, std::vector<Entry>, std::greater<>> open;
    g[start] = 0;
    open.emplace(h(start), h(start), start);
    int expanded = 0;
    while (!open.empty()) {
        const int p = std::get<2>(open.top());
        open.pop();
        if (closed[p]) continue;
        closed[p] = true;
        ++expanded;
        if (p == goal) return {g[p], expanded};    // 取出時才確定
        const int r = p / cols, c = p % cols;
        for (auto [nr, nc] : {std::pair{r - 1, c}, {r + 1, c}, {r, c - 1}, {r, c + 1}}) {
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] == '#') continue;
            const int q = nr * cols + nc;
            if (g[p] + 1 >= g[q]) continue;
            g[q] = g[p] + 1;
            open.emplace(g[q] + h(q), h(q), q);
        }
    }
    return {-1, expanded};
}
```

```python
import heapq

def grid_search(grid, use_estimate=True):
    """回傳 (最短路徑長度, 展開的格子數)；無法到達時長度為 None"""
    rows, cols = len(grid), len(grid[0])
    find = lambda mark: next((r, row.index(mark)) for r, row in enumerate(grid) if mark in row)
    start, goal = find('S'), find('G')

    def h(p):
        return abs(p[0] - goal[0]) + abs(p[1] - goal[1]) if use_estimate else 0

    g, closed = {start: 0}, set()
    heap = [(h(start), h(start), start)]       # 平手時先取 h 較小的
    while heap:
        _, _, p = heapq.heappop(heap)
        if p in closed:
            continue
        closed.add(p)
        if p == goal:                          # 取出時才確定
            return g[p], len(closed)
        r, c = p
        for q in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= q[0] < rows and 0 <= q[1] < cols and grid[q[0]][q[1]] != '#' and g[p] + 1 < g.get(q, float('inf')):
                g[q] = g[p] + 1
                heapq.heappush(heap, (g[q] + h(q), h(q), q))
    return None, len(closed)
```

```javascript
// 回傳 [最短路徑長度, 展開的格子數]；無法到達時長度為 null
function gridSearch(grid, useEstimate = true) {
  const cols = grid[0].length
  const cells = [...grid.join('')]
  const start = cells.indexOf('S')
  const goal = cells.indexOf('G')
  const row = (p) => Math.floor(p / cols)
  const h = (p) => (useEstimate ? Math.abs(row(p) - row(goal)) + Math.abs(p % cols - goal % cols) : 0)

  const g = new Map([[start, 0]])
  const open = new Set([start])
  let expanded = 0
  while (open.size) {
    // f 最小的先，平手時先取 h 較小的
    const p = [...open].reduce((a, b) => (g.get(b) + h(b) - g.get(a) - h(a) || h(b) - h(a) || b - a) < 0 ? b : a)
    open.delete(p)
    expanded++
    if (p === goal) return [g.get(p), expanded]   // 取出時才確定
    const neighbors = [p - cols, p + cols, p % cols ? p - 1 : -1, (p + 1) % cols ? p + 1 : -1]
    for (const q of neighbors) {
      if (q < 0 || q >= cells.length || cells[q] === '#') continue
      if (g.get(p) + 1 >= (g.get(q) ?? Infinity)) continue
      g.set(q, g.get(p) + 1)
      open.add(q)
    }
  }
  return [null, expanded]
}
```

回傳路徑長度與展開的格子數。`use_estimate` 設為假就是 Dijkstra，方便比較。JavaScript 版以逐一尋找代替堆積，寫法較短；大地圖應改用[[binary-heap|二元堆積]]。

## 常見錯誤

1. **看到終點就停。** 要等終點被**取出**，否則可能不是最短。
2. **估計與移動方式不符。** 可以斜走卻用曼哈頓距離，會高估。
3. **單位不一致。** 邊用「秒」，估計用「公尺」。
4. **平手時隨便選。** 空曠地圖上有大量平手，優先選 $h$ 較小的，可以少展開很多。

# 延伸學習 {#beyond level=6}

## 由來

Hart、Nilsson 與 Raphael 於 1968 年發表，源自史丹佛研究所的機器人 Shakey 的導航研究。

## 比較

| 方法 | 保證最短 | 使用估計 | 適合 |
| --- | :-: | :-: | --- |
| [[bfs|BFS]] | 每步等長時 | 否 | 沒有權重的圖 |
| [[dijkstra|Dijkstra]] | 是 | 否 | 要到所有點的距離 |
| 貪婪最佳優先 | 否 | 是 | 只求快 |
| **A*** | 估計不高估時 | 是 | 單一目標 |
| IDA* | 估計不高估時 | 是 | 記憶體很少 |

## 接下來可以讀什麼？

- [[minimax|Minimax]]：有對手時的搜尋。
- [[graph|圖]]：搜尋的對象如何表示。
