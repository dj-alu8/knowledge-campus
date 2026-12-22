---
id: tarjan-scc
slug: tarjan-scc
title: Tarjan 強連通元件
englishTitle: Tarjan's Strongly Connected Components Algorithm
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/graph-theory]
tags: [圖論, 強連通元件, SCC, DFS, low-link, 縮點]
difficulty: advanced
summary: 在有向圖中找出所有「彼此都能到達」的節點群。只做一次深度優先搜尋，用一個堆疊和一個數字 low 判斷每一群的邊界。
coreIdea: 如果一個節點的子樹無法回到比它更早的節點，它就是一個強連通元件的入口。
cover: { motif: graph/network, palette: terracotta }
metadata:
  timeComplexity: { best: O(V), average: O(V + E), worst: O(V + E) }
  spaceComplexity: O(V)
  complexityAssumptions: 使用相鄰串列，且「節點是否在堆疊上」能在 O(1) 查到。最佳情況是沒有任何邊。空間不含圖本身，包含呼叫堆疊。
  input: 有向圖 G = (V, E)
  output: 所有強連通元件，依縮點後的反向拓撲順序排列
  constraints: [只適用於有向圖, 遞迴版本受呼叫堆疊深度限制]
  designParadigm: [圖走訪, 深度優先搜尋]
  implementations: [cpp, python, javascript]
  applications: [循環相依分析, 縮點成 DAG, 2-SAT, 控制流程分析]
relationships:
  - { type: prerequisite, targetId: dfs, note: 整個演算法就是一次 DFS，加上 low 值與一個堆疊 }
  - { type: related, targetId: recursion, note: 遞迴返回時把 low 值帶回上一層 }
  - { type: alternative, label: Kosaraju 演算法 Kosaraju's Algorithm, note: 改做兩次 DFS，較容易理解，但需要反向圖 }
  - { type: related, label: 拓撲排序 Topological Sort, note: 元件的輸出順序就是縮點圖的反向拓撲順序 }
  - { type: application, label: 2-SAT, note: 變數與它的否定在同一元件時無解 }
references:
  - { title: Depth-First Search and Linear Graph Algorithms, authors: Robert Tarjan, year: 1972, source: 'SIAM Journal on Computing 1(2), 146–160', url: 'https://doi.org/10.1137/0201010', verified: true }
  - { title: A strong-connectivity algorithm and its applications in data flow analysis, authors: M. Sharir, year: 1981, source: 'Computers & Mathematics with Applications 7(1), 67–72', url: 'https://doi.org/10.1016/0898-1221(81)90008-0', verified: true }
  - { title: Path-based depth-first search for strong and biconnected components, authors: Harold N. Gabow, year: 2000, source: 'Information Processing Letters 74(3–4), 107–114', url: 'https://doi.org/10.1016/S0020-0190(00)00051-X', verified: true }
visualization: { pluginId: tarjan-scc, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

在有向圖中，如果 A 能走到 B，B 也能走回 A，兩者就是**強連通**的。彼此都強連通的最大一群節點，稱為**強連通元件**（Strongly Connected Component，SCC）。

Tarjan 演算法只做一次深度優先搜尋，就能找出全部的強連通元件。

## 為什麼需要它？

互相依賴的東西必須一起處理。找出這些群組後，把每一群縮成一個點，剩下的圖一定沒有環，很多問題因此變簡單。

## 解決什麼問題？

把有向圖的每個節點分到唯一一個強連通元件。

## 簡單範例

```mermaid
flowchart LR
  F --> A
  F --> E
  A --> B
  B --> C
  C --> A
  B --> D
  A --> E
  D --> E
  E --> D
```

- A、B、C 可以繞一圈，是一個元件。
- D、E 互相指向，是一個元件。
- 沒有人能走回 F，所以 F 自己是一個元件。

## 複雜度摘要

時間 $O(V + E)$，額外空間 $O(V)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

你沿著單行道探索一座城市，每到一個新路口就發一張流水號。探索時留意一件事：從這裡繼續走，**最早能回到幾號路口？**

如果從 5 號路口出發，怎麼走都回不到 5 號以前，那麼 5 號就是一個區域的入口。從它之後發現、還沒歸類的路口，都屬於這一區。

## 直觀解法與它的問題

對每個節點各做一次搜尋，得到它能到達的所有節點，再找出互相可達的配對。

這需要 $V$ 次走訪，時間是 $O(V(V + E))$。大量路段被重複走過，其實一次走訪就已經包含足夠的資訊。

## 一步步想到它

1. [[dfs|DFS]] 會遇到指回「進行中」節點的邊，這代表有環。環上的節點一定在同一個元件。
2. 多個環可能互相重疊，所以要知道的不只是有沒有環，而是**最早能回到哪裡**。
3. 給每個節點一個進入編號 `index`，並用 `low` 記錄它的子樹能連回的較早編號。
4. 若 `low` 等於自己的 `index`，表示回不到更早的地方，這個節點就是元件的入口，稱為**根**。
5. 還要知道元件包含誰。把走訪過的節點依序放進堆疊，遇到根時，從堆疊頂端一路取到根，就是整個元件。

## 核心設計思想

> 每個強連通元件在 DFS 樹中都是連在一起的一塊。找到這一塊的最高點，就能把整塊切下來。

## 圖像化：兩個堆疊

容易混淆的地方是，這裡有兩個不同的堆疊：

| | 呼叫堆疊 | 元件堆疊 |
| --- | --- | --- |
| 放什麼 | 目前路徑上的節點 | 走訪過但還沒歸類的節點 |
| 何時移除 | 節點處理完就返回 | 找到元件的根時，整批取出 |

一個節點可能已經返回，卻仍留在元件堆疊上，因為它的元件還沒找完整。

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 進入節點 $v$：`index[v]` 與 `low[v]` 都設為下一個流水號，並把 $v$ 放進堆疊。
2. 查看每條邊 $v \to w$：
   - $w$ 沒走訪過：遞迴走訪 $w$，返回後 `low[v] = min(low[v], low[w])`。
   - $w$ 還在堆疊上：`low[v] = min(low[v], index[w])`。
   - $w$ 已經不在堆疊上：它屬於已完成的元件，忽略。
3. 所有邊看完後，若 `low[v] == index[v]`，從堆疊取出節點直到取出 $v$，這些節點構成一個元件。
4. 對每個還沒走訪的節點重複以上步驟。

## 逐步範例

沿用前面的圖，鄰居依字母順序查看。

| 動作 | index / low | 元件堆疊 |
| --- | --- | --- |
| 進入 A | A 0/0 | A |
| 進入 B | B 1/1 | A B |
| 進入 C | C 2/2 | A B C |
| C → A，A 在堆疊上 | C 2/**0** | A B C |
| C 完成，B 取得 low | B 1/**0** | A B C |
| 進入 D | D 3/3 | A B C D |
| 進入 E | E 4/4 | A B C D E |
| E → D，D 在堆疊上 | E 4/**3** | A B C D E |
| E 完成，D 的 low 仍是 3 | D 3/3 | A B C D E |
| D 是根，**取出 {E, D}** | — | A B C |
| B 完成，A 的 low 仍是 0 | A 0/0 | A B C |
| A → E，E 不在堆疊上，忽略 | A 0/0 | A B C |
| A 是根，**取出 {C, B, A}** | — | （空） |
| 進入 F | F 5/5 | F |
| F → A、F → E，都不在堆疊上 | F 5/5 | F |
| F 是根，**取出 {F}** | — | （空） |

元件堆疊在 E 完成後的變化：

```diagram-array
A B C *D* *E* | D 的 low 等於 index，取出到 D 為止
A B C +D+ +E+ | 第一個元件完成
*A* *B* *C* | A 的 low 等於 index，取出到 A 為止
```

## 虛擬碼

```text
TARJAN(G)
  counter ← 0;  S ← empty stack
  for each v in V
      if index[v] is undefined
          VISIT(v)

VISIT(v)
  index[v] ← low[v] ← counter;  counter ← counter + 1
  push v onto S
  for each edge (v, w)
      if index[w] is undefined
          VISIT(w)
          low[v] ← min(low[v], low[w])
      else if w is on S
          low[v] ← min(low[v], index[w])
  if low[v] = index[v]              ▷ v 是元件的根
      pop nodes from S up to and including v
      output them as one component
```

# 深入分析 {#deep-dive level=4}

以下把一個元件中**最先進入**的節點稱為它的根。

## 正確性證明

**性質一：元件 $C$ 的節點都在根 $r$ 的子樹中，而且連成一塊。**
進入 $r$ 時，$C$ 的其他節點都還沒走訪，而且從 $r$ 出發可以只經過 $C$ 的節點到達它們（$C$ 中兩點之間的路徑不會離開 $C$）。所以它們都會在 $r$ 完成前被走訪，成為 $r$ 的後代。若 $u$ 在樹上位於 $r$ 到 $v \in C$ 的路徑中間，則 $r$ 可到 $u$，$u$ 可到 $v$，$v$ 又可回到 $r$，因此 $u$ 也在 $C$ 中。

**不變量：節點在堆疊上，若且唯若它已走訪，而且它的元件的根尚未完成。**
以下依節點完成的順序歸納：假設在此之前完成的節點都判斷正確，證明接著完成的 $v$ 也正確。

**性質二：`low[v]` 永遠是 $v$ 所在元件中某個節點的編號。**
考慮使用邊 $u \to w$ 且 $w$ 在堆疊上的時刻。由不變量，$w$ 的根 $r_w$ 尚未完成，所以 $r_w$ 在目前的呼叫路徑上，可以到達 $u$。於是 $r_w \to \dots \to u \to w \to \dots \to r_w$ 是一個環，$u$ 與 $w$ 同屬一個元件。

透過子節點傳回的值也成立。若子節點 $w$ 不是根，它與父節點 $v$ 在同一個元件（性質一）。若 $w$ 是根，則 `low[w] = index[w] > index[v]`，取最小值時不會改變 `low[v]`。

**若 $v$ 是根，則 `low[v] = index[v]`。**
根是元件中編號最小的節點，由性質二，`low[v]` 不可能更小。

**若 $v$ 不是根，則 `low[v] < index[v]`。**
令 $r$ 為它的根。$v$ 能走到 $r$，而 $r$ 不在 $v$ 的子樹中，所以路徑上有第一條離開子樹的邊 $x \to y$。$x$ 與 $y$ 都和 $v$ 在同一個元件。

- 查看這條邊時 $y$ 必定已走訪，否則它會成為 $x$ 的子節點，留在子樹中。
- $y$ 在 $v$ 完成前已走訪，又不是 $v$ 的後代，所以 `index[y] < index[v]`。
- $r$ 是 $v$ 的祖先，尚未完成，所以 $y$ 還在堆疊上，`low[x]` 會被更新為不大於 `index[y]` 的值。

$x$ 到 $v$ 的樹上路徑都在同一個元件中，這個值會一路傳回，所以 `low[v] ≤ index[y] < index[v]`。

**取出的節點恰好是一個元件。**
當根 $v$ 完成時，堆疊上從 $v$ 到頂端的節點，是 $v$ 的子樹中尚未取出的節點。子樹內其他的根都已完成，其元件已經取出，所以留下的節點都以 $v$ 為根。不變量因此繼續成立。$\blacksquare$

## 時間複雜度推導

每個節點進入一次，每條邊查看一次，每個節點進出堆疊各一次。以布林陣列查詢是否在堆疊上只要 $O(1)$，總時間為 $O(V + E)$。

若改成掃描堆疊來確認節點是否存在，每次最多要 $O(V)$，就不再是線性時間。

## 空間複雜度

`index`、`low`、堆疊標記與元件堆疊都是 $O(V)$，呼叫堆疊最深也是 $O(V)$。

## 輸出順序

若有一條邊從元件 $X$ 指向另一個元件 $Y$，則 $Y$ 一定比 $X$ **更早**輸出。

- 若先進入 $X$：$Y$ 的節點可從 $X$ 的根到達，而且從 $Y$ 回不到 $X$，所以 $Y$ 會在 $X$ 的根完成前全部處理完。
- 若先進入 $Y$：$Y$ 無法到達 $X$，所以 $Y$ 完成時 $X$ 還沒開始。

因此輸出順序是縮點圖的**反向拓撲順序**。範例依序輸出 {D, E}、{A, B, C}、{F}，反轉後就是 F → {A, B, C} → {D, E}。

## Edge Cases

- 沒有邊：每個節點自成一個元件。
- 節點指向自己（自環）：不影響分組，但單一節點的元件此時**有環**。用元件大小判斷環時，要另外檢查自環。
- 重複的邊：不影響結果。
- 不連通的圖：外層迴圈會涵蓋所有節點。
- 一條很長的鏈：遞迴深度等於節點數，可能溢位。

## 優點與缺點

**優點**：只需一次走訪、不需要反向圖、附帶得到縮點圖的拓撲資訊。

**缺點**：`low` 的意義不容易一眼看懂，正確性也比兩次 DFS 的做法難說明；遞迴版本有深度限制。

# 程式實作 {#implementation level=5}

## 遞迴版本

```cpp
#include <algorithm>
#include <vector>

class TarjanScc {
public:
    explicit TarjanScc(const std::vector<std::vector<int>>& graph)
        : graph_(graph), index_(graph.size(), -1), low_(graph.size()), onStack_(graph.size(), false) {
        for (int v = 0; v < static_cast<int>(graph.size()); ++v)
            if (index_[v] == -1) visit(v);
    }
    const std::vector<std::vector<int>>& components() const { return components_; }

private:
    void visit(int v) {
        index_[v] = low_[v] = counter_++;
        stack_.push_back(v);
        onStack_[v] = true;
        for (int w : graph_[v]) {
            if (index_[w] == -1) {
                visit(w);
                low_[v] = std::min(low_[v], low_[w]);
            } else if (onStack_[w]) {              // 已完成的元件要忽略
                low_[v] = std::min(low_[v], index_[w]);
            }
        }
        if (low_[v] != index_[v]) return;
        components_.emplace_back();                // v 是根，取出整個元件
        int w;
        do {
            w = stack_.back();
            stack_.pop_back();
            onStack_[w] = false;
            components_.back().push_back(w);
        } while (w != v);
    }

    const std::vector<std::vector<int>>& graph_;
    std::vector<int> index_, low_;
    std::vector<bool> onStack_;
    std::vector<int> stack_;
    std::vector<std::vector<int>> components_;
    int counter_ = 0;
};
```

```python
def tarjan_scc(graph):
    index, low = {}, {}
    stack, on_stack = [], set()
    components = []

    def visit(v):
        index[v] = low[v] = len(index)
        stack.append(v)
        on_stack.add(v)
        for w in graph[v]:
            if w not in index:
                visit(w)
                low[v] = min(low[v], low[w])
            elif w in on_stack:              # 已完成的元件要忽略
                low[v] = min(low[v], index[w])
        if low[v] == index[v]:               # v 是根，取出整個元件
            component = []
            while True:
                w = stack.pop()
                on_stack.remove(w)
                component.append(w)
                if w == v:
                    break
            components.append(component)

    for v in graph:
        if v not in index:
            visit(v)
    return components
```

```javascript
function tarjanScc(graph) {
  const index = new Map()
  const low = new Map()
  const stack = []
  const onStack = new Set()
  const components = []

  function visit(v) {
    low.set(v, index.size)
    index.set(v, index.size)
    stack.push(v)
    onStack.add(v)
    for (const w of graph[v]) {
      if (!index.has(w)) {
        visit(w)
        low.set(v, Math.min(low.get(v), low.get(w)))
      } else if (onStack.has(w)) {           // 已完成的元件要忽略
        low.set(v, Math.min(low.get(v), index.get(w)))
      }
    }
    if (low.get(v) !== index.get(v)) return
    const component = []                     // v 是根，取出整個元件
    let w
    do {
      w = stack.pop()
      onStack.delete(w)
      component.push(w)
    } while (w !== v)
    components.push(component)
  }

  for (const v of Object.keys(graph)) {
    if (!index.has(v)) visit(v)
  }
  return components
}
```

## 不用遞迴的版本

節點很多時，改用自己維護的呼叫堆疊 `work`，每一項記住節點和下一條要看的邊。

```cpp
#include <algorithm>
#include <cstddef>
#include <utility>
#include <vector>

std::vector<std::vector<int>> tarjanSccIterative(const std::vector<std::vector<int>>& graph) {
    const int n = static_cast<int>(graph.size());
    std::vector<int> index(n, -1), low(n), stack;
    std::vector<bool> onStack(n, false);
    std::vector<std::pair<int, std::size_t>> work;   // (節點, 下一條邊)
    std::vector<std::vector<int>> components;
    int counter = 0;
    auto enter = [&](int v) {
        index[v] = low[v] = counter++;
        stack.push_back(v);
        onStack[v] = true;
        work.push_back({v, 0});
    };
    for (int root = 0; root < n; ++root) {
        if (index[root] != -1) continue;
        enter(root);
        while (!work.empty()) {
            const int v = work.back().first;
            if (work.back().second < graph[v].size()) {
                const int w = graph[v][work.back().second++];
                if (index[w] == -1) enter(w);
                else if (onStack[w]) low[v] = std::min(low[v], index[w]);
                continue;
            }
            work.pop_back();                         // v 完成，把 low 傳回父節點
            if (!work.empty()) {
                const int parent = work.back().first;
                low[parent] = std::min(low[parent], low[v]);
            }
            if (low[v] != index[v]) continue;
            components.emplace_back();
            int w;
            do {
                w = stack.back();
                stack.pop_back();
                onStack[w] = false;
                components.back().push_back(w);
            } while (w != v);
        }
    }
    return components;
}
```

```python
def tarjan_scc_iterative(graph):
    index, low = {}, {}
    stack, on_stack = [], set()
    work, components = [], []                # work：(節點, 尚未查看的鄰居)

    def enter(v):
        index[v] = low[v] = len(index)
        stack.append(v)
        on_stack.add(v)
        work.append((v, iter(graph[v])))

    for root in graph:
        if root in index:
            continue
        enter(root)
        while work:
            v, neighbors = work[-1]
            w = next(neighbors, None)
            if w is not None:
                if w not in index:
                    enter(w)
                elif w in on_stack:
                    low[v] = min(low[v], index[w])
                continue
            work.pop()                       # v 完成，把 low 傳回父節點
            if work:
                parent = work[-1][0]
                low[parent] = min(low[parent], low[v])
            if low[v] == index[v]:
                component = []
                while True:
                    w = stack.pop()
                    on_stack.remove(w)
                    component.append(w)
                    if w == v:
                        break
                components.append(component)
    return components
```

```javascript
function tarjanSccIterative(graph) {
  const index = new Map()
  const low = new Map()
  const stack = []
  const onStack = new Set()
  const work = []                            // { v, next }：節點與下一條邊
  const components = []

  function enter(v) {
    low.set(v, index.size)
    index.set(v, index.size)
    stack.push(v)
    onStack.add(v)
    work.push({ v, next: 0 })
  }

  for (const root of Object.keys(graph)) {
    if (index.has(root)) continue
    enter(root)
    while (work.length) {
      const frame = work[work.length - 1]
      const v = frame.v
      if (frame.next < graph[v].length) {
        const w = graph[v][frame.next++]
        if (!index.has(w)) enter(w)
        else if (onStack.has(w)) low.set(v, Math.min(low.get(v), index.get(w)))
        continue
      }
      work.pop()                             // v 完成，把 low 傳回父節點
      if (work.length) {
        const parent = work[work.length - 1].v
        low.set(parent, Math.min(low.get(parent), low.get(v)))
      }
      if (low.get(v) !== index.get(v)) continue
      const component = []
      let w
      do {
        w = stack.pop()
        onStack.delete(w)
        component.push(w)
      } while (w !== v)
      components.push(component)
    }
  }
  return components
}
```

## 輸入與輸出

```python
graph = {
    "A": ["B", "E"], "B": ["C", "D"], "C": ["A"],
    "D": ["E"], "E": ["D"], "F": ["A", "E"],
}
print(tarjan_scc(graph))             # [['E', 'D'], ['C', 'B', 'A'], ['F']]
print(tarjan_scc_iterative(graph))   # [['E', 'D'], ['C', 'B', 'A'], ['F']]
```

每個節點都必須是 `graph` 的鍵，即使它沒有出邊。Python 的非遞迴版本以 `None` 表示鄰居已看完，因此節點名稱不可以是 `None`。

## 常見錯誤

1. **沒有檢查節點是否還在堆疊上。** 範例中 F → A 會把 F 的 low 變成 0，F 就不會被當成根，最後完全沒有輸出。
2. **把「在元件堆疊上」當成「在目前路徑上」。** 已經返回的節點仍可能留在元件堆疊上，這時仍要更新 low。
3. **在節點返回時就從元件堆疊移除。** 只有找到根時才能整批取出。
4. **以為 `low` 一定是能到達的最小編號。** 它只保證足以判斷根。例如 0 → 1 → 2 → 3，另有 3 → 2 與 2 → 0：節點 3 可以走到 0，但 `low[3]` 是 2。
5. **把元件的輸出順序當成拓撲順序。** 它是反向的，使用前要反轉。

# 延伸學習 {#beyond level=6}

## 實務應用

- **循環相依**：找出互相引用的模組或套件。大於一個節點的元件就是需要拆解的群組。
- **縮點**：把每個元件縮成一點得到 DAG，再做拓撲排序或[[fibonacci-dp|動態規劃]]。
- **2-SAT**：把條件轉成蘊含圖，若某個變數和它的否定在同一元件，就無解。
- **資料流分析**：編譯器處理控制流程圖中的迴圈時，可以先找出強連通的區塊。

## 何時適合使用

需要有向圖的互相可達群組，或想先消除環再處理剩下的 DAG。

## 何時不適合使用

- 無向圖：一般的 [[bfs|BFS]] 或 [[dfs|DFS]] 就能找出連通元件。
- 只想知道有沒有環：DFS 的三色標記更簡單。
- 圖會持續增加邊：每次都要重新計算，應考慮專門處理動態圖的方法。

## 相似演算法比較

| | Tarjan | Kosaraju |
| --- | --- | --- |
| DFS 次數 | 1 | 2 |
| 需要反向圖 | 否 | 是 |
| 時間 | $O(V + E)$ | $O(V + E)$ |
| 判斷元件的依據 | low 值 | 第一次 DFS 的完成順序 |
| 元件輸出順序 | 反向拓撲順序 | 拓撲順序（第二次在反向圖上走訪時） |
| 理解難度 | 較高 | 較低 |

Kosaraju 的做法也出現在 Sharir 於 1981 年發表的論文中，因此有時合稱 Kosaraju–Sharir 演算法。

## 變體與改良

- **以路徑為基礎的方法**：Gabow 於 2000 年的論文以另一個堆疊取代 low 值，同樣是線性時間。
- **橋與關節點**：在無向圖上使用相近的 low 概念，可以找出移除後會使圖斷開的邊或節點。兩者的更新規則不同，不能直接套用本書的程式。

## 接下來可以讀什麼？

若對「進入」與「完成」的順序還不熟，先回到 [[dfs|深度優先搜尋]]，特別是邊的分類與環偵測。
