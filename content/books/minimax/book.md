---
id: minimax
slug: minimax
title: "Minimax 與 Alpha-Beta 剪枝"
englishTitle: "Minimax and Alpha-Beta Pruning"
type: algorithm
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/search-reasoning]
tags: ["對局樹","零和遊戲","剪枝","西洋棋"]
difficulty: intermediate
summary: "棋類程式的基礎。Alpha-Beta 剪枝跳過不可能影響結果的走法，答案完全相同，卻能看得更深。"
coreIdea: "假設對手每次都走最好的一步，再從剩下的結果中挑對自己最好的。"
cover: { motif: recursion, palette: plum }
metadata:
  timeComplexity: { best: "O(b^(d/2))", average: "O(b^d)", worst: "O(b^d)" }
  spaceComplexity: "O(bd)"
  complexityAssumptions: "每步 b 種走法、深度 d；最好情況為 alpha-beta 且每次都先試最好的走法，平均欄列出不剪枝的 minimax"
  input: "對局樹（或目前局面與走法規則）"
  output: "雙方都走最好時的結果與最佳走法"
  constraints: ["適用於雙人、零和、資訊公開的遊戲","複雜的遊戲無法搜尋到底，必須估計局面好壞"]
  designParadigm: ["遞迴","窮舉搜尋","分支限界"]
  applications: ["井字棋與西洋棋程式","對抗情境下的決策分析"]
  implementations: [cpp, python, javascript]
relationships:
  - { type: prerequisite, targetId: recursion, note: "每一層都是同樣的問題，只是換人" }
  - { type: related, targetId: dfs, note: "以深度優先走訪對局樹" }
  - { type: related, targetId: a-star-search, note: "沒有對手時的搜尋" }
  - { type: related, targetId: driving-side, note: 利益一致時的賽局 }
references:
  - { title: "Programming a Computer for Playing Chess", authors: "Claude E. Shannon", year: 1950, source: "Philosophical Magazine 41(314), 256–275", url: "https://doi.org/10.1080/14786445008521796", verified: true }
  - { title: "An Analysis of Alpha-Beta Pruning", authors: "Donald E. Knuth, Ronald W. Moore", year: 1975, source: "Artificial Intelligence 6(4), 293–326", url: "https://doi.org/10.1016/0004-3702(75)90019-3", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

下棋時你想的是：「如果我走這步，對方會怎麼回？」Minimax 把這個想法寫成規則：

- 輪到**我**（MAX）：選分數最**大**的走法。
- 輪到**對方**（MIN）：假設對方會選分數最**小**的走法。

## 簡單範例

我有三種走法，對方各有三種回應，數字是最後對我的分數：

```mermaid
flowchart TD
  R["MAX = 3"] --> A["A: MIN = 3"]
  R --> B["B: MIN = 2"]
  R --> C["C: MIN = 2"]
  A --> a1["3"]
  A --> a2["12"]
  A --> a3["8"]
  B --> b1["2"]
  B -.-> b2["4"]
  B -.-> b3["6"]
  C --> c1["14"]
  C --> c2["5"]
  C --> c3["2"]
```

- 走 A：對方會選 3。
- 走 B：對方會選 2。
- 走 C：對方會選 2。

所以走 A，結果是 **3**。B 之中雖然有 6，C 之中有 14，但對方不會讓你得到。

## 剪枝

看 B 時，第一個回應就是 2，已經比 A 的 3 差。剩下的 4 和 6 不必再看，因為對方至少能讓 B 變成 2 或更低。

# 建立直覺 {#intuition level=2}

## 生活化比喻

你和弟弟分蛋糕：你選一盤，他從那盤中挑一塊給你。你當然知道他會給你最小的。所以別看每盤裡最大的那塊，要看**每盤最小的那塊**，選其中最大的。

看到第二盤的第一塊就比第一盤最小的還小時，這盤就不必再看了。這就是剪枝。

## 對手如果會犯錯呢？

Minimax 保證的是**最壞情況**下的結果。對手沒有走最好的一步，你的結果只會一樣或更好。但若你很了解對手的弱點，冒險的走法可能得到更多，那不是 minimax 考慮的事。

# 運作原理 {#how-it-works level=3}

## Alpha 與 Beta

搜尋時帶著兩個數字：

- $\alpha$：MAX 目前**至少**能得到的分數。
- $\beta$：MIN 目前能把分數壓到**最多**多少。

一旦 $\alpha \ge \beta$，這個分支不可能被雙方選中，立刻停止。

```text
search(node, α, β, maximizing):
    if node is a leaf: return its score
    if maximizing:
        for each child:
            α ← max(α, search(child, α, β, false))
            if α ≥ β: break
        return α
    else:
        for each child:
            β ← min(β, search(child, α, β, true))
            if α ≥ β: break
        return β
```

## 逐步範例

| 分支 | 看過的葉節點 | 結果 | $\alpha$ |
| :-: | --- | :-: | :-: |
| A | 3、12、8 | 3 | 3 |
| B | 2，然後剪掉 4、6 | ≤ 2 | 3 |
| C | 14、5、2 | 2 | 3 |

9 個葉節點只看了 7 個，答案同樣是 3。C 若先看到 2，就能只看 1 個，所以**走法的順序很重要**。

# 深入分析 {#deep-dive level=4}

## 為什麼剪枝不影響答案？

在 MIN 節點，結果只會越來越小。若它已經 $\le \alpha$，表示 MAX 在更上層已有不輸它的選擇，不管剩下的孩子是多少，MAX 都不需要走進這裡。MAX 節點同理。因此根節點的值不變。

## 能省多少？

Knuth 與 Moore 在 1975 年分析：每步 $b$ 種走法、深度 $d$ 的均勻樹，若每次都先試最好的走法，只需檢查

$$
b^{\lceil d/2 \rceil} + b^{\lfloor d/2 \rfloor} - 1
$$

個葉節點。$b = 35$、$d = 4$ 時，從 1,500,625 個降為 2,449 個。換句話說，同樣的時間大約能看**兩倍深**。最差的順序則一個也剪不掉。

## 搜尋不到底怎麼辦？

Shannon 在 1950 年估計，西洋棋可能的對局約有 $10^{120}$ 種，不可能全部看完。他提出的做法沿用至今：搜尋到某個深度就停，用**評估函數**估計局面，例如子力與位置。

停在交換棋子的途中會嚴重誤判，例如剛吃掉一子、下一步就會被吃回。因此實際程式會把激烈的變化再多看幾步，稱為**寧靜搜尋**。

# 程式實作 {#implementation level=5}

## 實作

巢狀清單代表對局樹，數字是葉節點。回傳值包含看過幾個葉節點：

```cpp
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>

struct Node {
    int score = 0;                     // 只有葉節點使用
    std::vector<Node> children;
};

int minimax(const Node& node, bool maximizing = true) {
    if (node.children.empty()) return node.score;
    int best = maximizing ? INT_MIN : INT_MAX;
    for (const auto& child : node.children) {
        int score = minimax(child, !maximizing);
        best = maximizing ? std::max(best, score) : std::min(best, score);
    }
    return best;
}

// 回傳 {分數, 看過的葉節點數}
std::pair<int, int> alpha_beta(const Node& node, int alpha = INT_MIN, int beta = INT_MAX, bool maximizing = true) {
    if (node.children.empty()) return {node.score, 1};
    int seen = 0;
    for (const auto& child : node.children) {
        auto [score, count] = alpha_beta(child, alpha, beta, !maximizing);
        seen += count;
        if (maximizing) alpha = std::max(alpha, score);
        else beta = std::min(beta, score);
        if (alpha >= beta) break;      // 雙方不會同時選到這裡
    }
    return {maximizing ? alpha : beta, seen};
}
```

```python
def minimax(node, maximizing=True):
    if not isinstance(node, list):
        return node
    scores = [minimax(child, not maximizing) for child in node]
    return max(scores) if maximizing else min(scores)

def alpha_beta(node, alpha=float('-inf'), beta=float('inf'), maximizing=True):
    """回傳 (分數, 看過的葉節點數)"""
    if not isinstance(node, list):
        return node, 1
    seen = 0
    for child in node:
        score, count = alpha_beta(child, alpha, beta, not maximizing)
        seen += count
        if maximizing:
            alpha = max(alpha, score)
        else:
            beta = min(beta, score)
        if alpha >= beta:
            break                      # 雙方不會同時選到這裡
    return (alpha if maximizing else beta), seen
```

```javascript
function minimax(node, maximizing = true) {
  if (!Array.isArray(node)) return node
  const scores = node.map((child) => minimax(child, !maximizing))
  return maximizing ? Math.max(...scores) : Math.min(...scores)
}

// 回傳 [分數, 看過的葉節點數]
function alphaBeta(node, alpha = -Infinity, beta = Infinity, maximizing = true) {
  if (!Array.isArray(node)) return [node, 1]
  let seen = 0
  for (const child of node) {
    const [score, count] = alphaBeta(child, alpha, beta, !maximizing)
    seen += count
    if (maximizing) alpha = Math.max(alpha, score)
    else beta = Math.min(beta, score)
    if (alpha >= beta) break           // 雙方不會同時選到這裡
  }
  return [maximizing ? alpha : beta, seen]
}
```

## 常見錯誤

1. **分數的視角不一致。** 所有分數都要從同一方的角度計算。
2. **剪枝時上下界傳錯。** 先寫純 minimax，再用大量隨機的樹確認兩者答案相同。
3. **不分輸贏的早晚。** 應讓較快的勝利分數略高，否則程式可能一直拖延不下致勝的一步。
4. **剪枝後的值當成精確值保存。** 它只是上界或下界。

# 延伸學習 {#beyond level=6}

## 比較

| 方法 | 需要評估函數 | 適合 |
| --- | :-: | --- |
| Minimax | 搜尋不到底時 | 很小的遊戲，例如井字棋 |
| Alpha-Beta | 搜尋不到底時 | 西洋棋等走法不太多的遊戲 |
| Expectimax | 搜尋不到底時 | 有骰子等隨機因素 |
| 蒙地卡羅樹搜尋 | 不一定 | 走法很多、難以評估，例如圍棋 |

## 井字棋的結論

把井字棋完整搜尋一遍，雙方都走最好時一定**和局**。

## 接下來可以讀什麼？

- [[a-star-search|A* 搜尋]]：沒有對手的搜尋。
- [[neural-network|神經網路]]：現代棋類程式用它評估局面。
