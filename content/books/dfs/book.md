---
id: dfs
slug: dfs
title: 深度優先搜尋
englishTitle: Depth-First Search
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/graph-theory, algorithm/backtracking]
tags: [圖論, 走訪, 堆疊, 遞迴, 環偵測]
difficulty: beginner
summary: 沿著一條路走到底，走不下去再退回上一個路口。走訪過程中的「進入」與「離開」順序，會透露圖的結構。
coreIdea: 先把一個分支完整探索完，再處理下一個分支。
cover: { motif: graph/dfs, palette: plum }
metadata:
  timeComplexity: { best: O(V), average: O(V + E), worst: O(V + E) }
  spaceComplexity: O(V)
  complexityAssumptions: 使用相鄰串列並走訪整張圖。最佳情況是沒有任何邊。空間不含圖本身，最壞情況是深度為 V 的呼叫堆疊。
  input: 圖 G = (V, E)
  output: 走訪順序；可延伸為環偵測、拓撲排序等結果
  constraints: [不保證找到最短路徑, 遞迴版本受呼叫堆疊深度限制]
  designParadigm: [圖走訪, 回溯]
  implementations: [cpp, python, javascript]
  applications: [環偵測, 拓撲排序, 連通元件, 迷宮與組合搜尋]
relationships:
  - { type: prerequisite, targetId: recursion, note: 最自然的寫法就是遞迴 }
  - { type: prerequisite, targetId: graph, note: 以節點與邊描述連接關係 }
  - { type: alternative, targetId: bfs, note: 一層層往外走，能找到無權重最短路徑 }
  - { type: used-by, targetId: tarjan-scc, note: 在一次 DFS 中找出所有強連通元件 }
  - { type: application, label: 拓撲排序 Topological Sort, note: 完成順序反轉就是拓撲順序 }
references:
  - { title: Depth-First Search and Linear Graph Algorithms, authors: Robert Tarjan, year: 1972, source: 'SIAM Journal on Computing 1(2), 146–160', url: 'https://doi.org/10.1137/0201010', verified: true }
visualization: { pluginId: dfs, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

深度優先搜尋（DFS）選一個鄰居走下去，一直走到沒有新節點，再退回上一個還有其他選擇的節點。

## 為什麼需要它？

它記得「目前走過的路徑」，因此能回答結構性的問題：有沒有環？哪些任務必須先做？圖分成幾塊？

## 解決什麼問題？

走訪所有可到達的節點，並利用進入與離開的順序分析圖的結構。

## 簡單範例

```mermaid
flowchart TD
  A --> B
  A --> C
  B --> D
  C --> D
```

依字母順序選擇鄰居：A → B → D，退回 B，退回 A，再走 C。D 已經走過，所以結束。走訪順序為 A、B、D、C。

## 複雜度摘要

走訪整張圖的時間為 $O(V + E)$；額外空間 $O(V)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

走迷宮時，手上拉著一條線。每到路口選一條沒走過的路；遇到死路就沿著線退回上一個路口。線的長度就是你目前的深度。

## 直觀解法與它的問題

隨意亂走可能重複繞圈，也可能漏掉角落。需要兩件東西：**標記**走過的地方，以及記住**怎麼退回去**。

## 一步步想到它

1. 為了不繞圈，走過的節點要標記。
2. 為了能退回，要記住來時的路，而且最後進入的要最先離開。
3. 後進先出就是堆疊，函式呼叫本身就是堆疊。
4. 所以「走訪一個節點」就是「標記它，再走訪每個未標記的鄰居」。

## 核心設計思想

> 從一個節點離開時，它後面能到達的新節點都已經處理完畢。

這個「完成」的時刻，是拓撲排序等應用的基礎。

## 圖像化：進入與離開

| 節點 | 進入 | 離開 |
| :-: | :-: | :-: |
| A | 1 | 8 |
| B | 2 | 5 |
| D | 3 | 4 |
| C | 6 | 7 |

區間像括號一樣，要不完全包含，要不完全分開：`A( B( D( ) ) C( ) )`。

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 標記目前節點，處理它。
2. 依序查看每個鄰居；若未標記，就遞迴走訪。
3. 所有鄰居看完後返回上一層。
4. 若要涵蓋不連通的圖，對每個未標記的節點重複上述過程。

## 逐步範例

| 呼叫堆疊 | 動作 | 走訪順序 |
| --- | --- | --- |
| A | 進入 A，選 B | A |
| A B | 進入 B，選 D | A B |
| A B D | D 沒有出邊，返回 | A B D |
| A B | B 沒有其他鄰居，返回 | A B D |
| A C | 進入 C，D 已標記 | A B D C |
| （空） | 全部完成 | A B D C |

## 虛擬碼

```text
DFS(G)
  for each u in V
      if u is not visited
          VISIT(u)

VISIT(u)
  mark u as visited
  for each neighbor v of u
      if v is not visited
          VISIT(v)
  ▷ 此處是 u 的「完成」時刻
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**從 $s$ 可到達的節點都會被走訪。** 反證：假設 $v$ 可到達但未走訪。取一條從 $s$ 到 $v$ 的路徑，令 $y$ 是路徑上第一個未走訪的節點，$x$ 是它的前一個。$x$ 已走訪，所以演算法檢查過邊 $(x, y)$。當時若 $y$ 未標記就會走訪它，矛盾。

**一定會停止。** 每個節點只標記一次，遞迴呼叫最多 $V$ 次。

## 時間複雜度推導

每個節點進入一次，其相鄰串列被掃描一次。總和為 $O(V + E)$。

## 空間複雜度

標記表 $O(V)$，呼叫堆疊最深 $O(V)$（例如一條鏈）。

## 邊的分類與環偵測

有向圖中，用三種狀態標記節點：未走訪、進行中（仍在堆疊上）、已完成。

- 走到**進行中**的節點：形成**返回邊**，代表有環。
- 走到**已完成**的節點：不是環，只是另一條路。

**定理**：有向圖有環，若且唯若 DFS 會遇到返回邊。若有環，令 $v$ 為環上最先進入的節點，在 $v$ 完成之前，環上其他節點都會被走訪，包含指回 $v$ 的那個節點，此時 $v$ 仍在進行中。反方向則由返回邊加上堆疊中的路徑直接構成環。

## Edge Cases

- 無向圖偵測環時，必須忽略剛走來的那一條邊。
- 走訪順序取決於鄰居的排列順序，答案可能不唯一。
- DFS 找到的路徑**不保證最短**。

## 優點與缺點

**優點**：程式簡短、路徑資訊自然保留在堆疊中、在窄而深的圖上省記憶體。

**缺點**：不保證最短、遞迴可能溢位、在無限深的狀態空間中可能永遠回不來。

# 程式實作 {#implementation level=5}

## 走訪順序

```cpp
#include <vector>

void visit(const std::vector<std::vector<int>>& graph, int u,
           std::vector<bool>& seen, std::vector<int>& order) {
    seen[u] = true;
    order.push_back(u);
    for (int v : graph[u])
        if (!seen[v]) visit(graph, v, seen, order);
}

std::vector<int> dfs(const std::vector<std::vector<int>>& graph) {
    std::vector<bool> seen(graph.size(), false);
    std::vector<int> order;
    for (int u = 0; u < static_cast<int>(graph.size()); ++u)  // 涵蓋不連通的部分
        if (!seen[u]) visit(graph, u, seen, order);
    return order;
}
```

```python
def dfs(graph):
    seen, order = set(), []

    def visit(u):
        seen.add(u)
        order.append(u)
        for v in graph[u]:
            if v not in seen:
                visit(v)

    for u in graph:                  # 涵蓋不連通的部分
        if u not in seen:
            visit(u)
    return order
```

```javascript
function dfs(graph) {
  const seen = new Set()
  const order = []
  function visit(u) {
    seen.add(u)
    order.push(u)
    for (const v of graph[u]) {
      if (!seen.has(v)) visit(v)
    }
  }
  for (const u of Object.keys(graph)) {   // 涵蓋不連通的部分
    if (!seen.has(u)) visit(u)
  }
  return order
}
```

## 應用：偵測有向圖的環

```cpp
#include <vector>

// state：0 未走訪、1 進行中、2 已完成
bool findsCycle(const std::vector<std::vector<int>>& graph, int u, std::vector<int>& state) {
    state[u] = 1;
    for (int v : graph[u]) {
        if (state[v] == 1) return true;                        // 返回邊
        if (state[v] == 0 && findsCycle(graph, v, state)) return true;
    }
    state[u] = 2;
    return false;
}

bool hasCycle(const std::vector<std::vector<int>>& graph) {
    std::vector<int> state(graph.size(), 0);
    for (int u = 0; u < static_cast<int>(graph.size()); ++u)
        if (state[u] == 0 && findsCycle(graph, u, state)) return true;
    return false;
}
```

```python
def has_cycle(graph):
    state = {u: 0 for u in graph}         # 0 未走訪、1 進行中、2 已完成

    def visit(u):
        state[u] = 1
        for v in graph[u]:
            if state[v] == 1:             # 返回邊
                return True
            if state[v] == 0 and visit(v):
                return True
        state[u] = 2
        return False

    return any(state[u] == 0 and visit(u) for u in graph)
```

```javascript
function hasCycle(graph) {
  const state = {}                        // undefined 未走訪、1 進行中、2 已完成
  function visit(u) {
    state[u] = 1
    for (const v of graph[u]) {
      if (state[v] === 1) return true     // 返回邊
      if (!state[v] && visit(v)) return true
    }
    state[u] = 2
    return false
  }
  return Object.keys(graph).some((u) => !state[u] && visit(u))
}
```

## 輸入與輸出

```python
graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}
print(dfs(graph))         # ['A', 'B', 'D', 'C']
print(has_cycle(graph))   # False
```

## 常見錯誤

1. **用兩種狀態偵測有向圖的環。** 範例中 C → D 指向已完成的節點，不是環。必須區分「進行中」與「已完成」。
2. **把 DFS 找到的路徑當成最短路徑。** 應使用 [[bfs|BFS]]。
3. **大型圖使用遞迴。** 深度可能超過堆疊限制，應改用自己維護的堆疊。
4. **只從一個節點開始。** 不連通的部分會被漏掉。

# 延伸學習 {#beyond level=6}

## 實務應用

套件管理器檢查循環相依、建置系統決定編譯順序、編譯器分析控制流程、數獨與八皇后等回溯搜尋。

## 何時適合使用

需要環、拓撲順序、連通元件等結構資訊，或要列舉所有可能。

## 何時不適合使用

需要最短步數，或分支可能無限深時。

## 相似演算法比較

| | BFS | DFS |
| --- | --- | --- |
| 資料結構 | 佇列 | 堆疊或遞迴 |
| 順序 | 由近到遠 | 一路到底 |
| 無權重最短路徑 | 是 | 否 |
| 記憶體取決於 | 圖的寬度 | 圖的深度 |
| 典型應用 | 最短步數 | 環、拓撲排序、回溯 |

## 變體與改良

- **反覆加深 DFS**：限制深度並逐步放寬，兼具 DFS 的低記憶體與 BFS 的最短步數性質。
- **回溯法**：離開節點時還原狀態，用來列舉組合。
- **[[tarjan-scc|Tarjan 演算法]]**：記錄可回溯到的最早節點，以線性時間找出強連通元件。

## 接下來可以讀什麼？

若還不熟悉呼叫堆疊，先讀 [[recursion|遞迴]]；接著讀 [[bfs|廣度優先搜尋]]做比較。
