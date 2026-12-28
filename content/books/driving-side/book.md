---
id: driving-side
slug: driving-side
title: 靠左還是靠右？
englishTitle: "Left or Right? How Conventions Form"
type: concept
collectionIds: [mathematics]
categoryIds: [mathematics/game-theory]
tags: [賽局理論, 協調賽局, 慣例, 行駛方向]
difficulty: beginner
summary: 慣例如何形成的賽局理論。靠左和靠右一樣安全，重要的是大家選同一邊。這本書用本站的交通資料，說明慣例為什麼穩定、什麼時候會改變，以及瑞典為什麼要在一天之內全國換邊。
coreIdea: 有些選擇沒有哪個比較好，只有「和別人一樣」比較好；一旦大家都這麼做，就沒有人想獨自改變。
cover: { motif: graph/network, palette: mustard }
metadata:
  applications: [交通規則, 技術標準與插頭規格, 語言與禮儀, 制度改革的時機]
  constraints: [把國家簡化成只在意鄰國的單一決策者, 沒有計入改變所需的費用]
  implementations: [cpp, python, javascript]
relationships:
  - { type: related, targetId: minimax, note: 對手利益相反的賽局；這裡則是利益一致 }
  - { type: related, targetId: graph, note: 把國家當成點、陸地邊界當成邊 }
  - { type: application, targetId: traffic-se, note: 1967 年一天之內由靠左改為靠右 }
  - { type: application, targetId: traffic-gb, note: 靠左行駛的代表 }
  - { type: application, targetId: traffic-th, note: 多數陸地鄰國靠另一邊 }
  - { type: related, targetId: british-empire, note: 許多靠左的國家曾是它的一部分，但不是全部 }
references:
  - { title: Convention, authors: David Lewis, year: 2002, source: 'Blackwell（1969 年初版的重印）', url: 'https://doi.org/10.1002/9780470693711', verified: true }
  - { title: Equilibrium points in n-person games, authors: John F. Nash, year: 1950, source: 'Proceedings of the National Academy of Sciences 36(1), 48–49', url: 'https://doi.org/10.1073/pnas.36.1.48', verified: true }
  - { title: The Economics of Convention, authors: H. Peyton Young, year: 1996, source: 'Journal of Economic Perspectives 10(2), 105–122', url: 'https://doi.org/10.1257/jep.10.2.105', verified: true }
  - { title: The Evolution of Conventions, authors: H. Peyton Young, year: 1993, source: 'Econometrica 61(1), 57', url: 'https://doi.org/10.2307/2951778', verified: true }
  - { title: 'Competing Technologies, Increasing Returns, and Lock-In by Historical Events', authors: W. Brian Arthur, year: 1989, source: 'The Economic Journal 99(394), 116', url: 'https://doi.org/10.2307/2234208', verified: true }
  - { title: Dagen H, source: Wikipedia, url: 'https://en.wikipedia.org/wiki/Dagen_H', verified: true }
  - { title: Left- and right-hand traffic, source: Wikipedia, url: 'https://en.wikipedia.org/wiki/Left-_and_right-hand_traffic', verified: true }
status: published
createdAt: 2026-12-28
updatedAt: 2026-12-28
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

開車靠左還是靠右，沒有哪一邊天生比較好。真正重要的是**所有人選同一邊**。這種「和別人一致就好」的情況，稱為**協調賽局**。

## 世界現在的樣子

```map-figure
driving | 各地的行駛方向
```

## 為什麼值得研究？

兩種選擇都行得通，為什麼幾乎沒有國家會改？又為什麼瑞典改了？同一套道理，也能解釋插頭的形狀、鍵盤的排列與檔案格式。

## 重點摘要

- 大家都靠左、大家都靠右，兩種狀態都穩定。
- 一個人單獨改變只會更糟，所以要改就得一起改。
- 目前的慣例不一定是最好的，可能只是先到。

# 建立直覺 {#intuition level=2}

## 走廊上的兩個人

兩個人迎面走來，同時往同一側閃，又同時往另一側閃。他們沒有利益衝突，都想順利通過，只是不知道對方會選哪邊。

如果這棟大樓的人都習慣靠右走，問題就消失了。**慣例的價值，就是讓你不必猜。**

## 寫成表格

假設同側得 1 分，不同側得 0 分（兩人的得分相同）：

| | 對方靠左 | 對方靠右 |
| --- | :-: | :-: |
| **你靠左** | 1 | 0 |
| **你靠右** | 0 | 1 |

左上與右下都是**納許均衡**：給定對方的選擇，誰也不想單獨改變。賽局理論能告訴你有兩個穩定狀態，卻不能告訴你會落在哪一個，那要看歷史。

## 臨界點

假設一群人裡，靠右的比例是 $p$。你隨機遇到其中一位：

- 靠右，順利通過的機率是 $p$。
- 靠左，順利通過的機率是 $1 - p$。

超過一半的人靠右時，你就該靠右。你加入之後 $p$ 又更高，下一個人更想靠右。所以中間的平衡點站不住，一偏就會滑向某一邊。

# 運作原理 {#how-it-works level=3}

## 當鄰居影響你

國家也有類似的處境。跨越邊界時若兩國方向不同，就需要換邊的立體交叉或號誌，買賣車輛也比較麻煩。

把國家當成點、陸地邊界當成邊，使用一個簡單的規則：

1. 數一數有多少鄰國和自己不同側。
2. 超過一半，就改到另一側。
3. 重複，直到沒有人想改。

## 逐步範例

四個國家，A 與 B、C、D 相鄰，B 與 C 相鄰。A 靠左，其餘靠右：

| 步驟 | A | B | C | D | 不一致的邊界 |
| --- | :-: | :-: | :-: | :-: | :-: |
| 開始 | 左 | 右 | 右 | 右 | 3 |
| A 看到 3 個鄰國都靠右，於是改變 | 右 | 右 | 右 | 右 | 0 |

## 用本站的真實資料檢查

把本站的行駛方向與底圖的陸地邊界放在一起計算：

| 項目 | 數量 |
| --- | ---: |
| 兩側都有資料的陸地邊界 | 320 條 |
| 兩側方向不同的邊界 | 29 條 |
| 靠左的國家與地區 | 73 個 |
| 其中在地圖上沒有陸地鄰居的 | 43 個 |

九成以上的陸地邊界，兩側方向相同。靠左的地方有將近六成是島嶼或沒有陸地鄰居，受到的影響自然較小。

真正「多數陸地鄰居都在另一側」的只有 9 個：[[traffic-th|泰國]]、緬甸、巴基斯坦、烏干達、肯亞、蘇利南、蓋亞那，以及香港、澳門。

## 模型漏掉了什麼？

照這個規則，它們應該會改，但現實中沒有。緬甸甚至是一個改過的國家。原因是模型忽略了改變的**成本**：道路標誌、公車車門、駕駛習慣，以及已經上路的車。這正好說明慣例為什麼難以改變。

# 深入分析 {#deep-dive level=4}

## 為什麼這個過程一定會停？

**不變量**：每次有國家改變，不一致的邊界總數一定減少。

設某國有 $k$ 個鄰國，其中 $d$ 個與它不同側。它只在 $d > k/2$ 時改變。改變之後，原本不同的 $d$ 條變成一致，原本一致的 $k - d$ 條變成不一致，總數的變化是

$$
(k - d) - d = k - 2d < 0
$$

總數是非負整數，每次至少減 1，所以改變的次數不會超過一開始不一致的邊界數。這種「每個人只顧自己，卻有一個共同的量一直下降」的賽局，稱為**位能賽局**。

它保證會停，但不保證停在全世界都同一側。一群彼此相鄰、都靠左的國家可以一直維持下去，南部非洲就是例子。

## 一邊比較好時，臨界點在哪裡？

若大家都靠左時好處是 $a$，都靠右時是 $b$，靠右划算的條件是 $pb > (1-p)a$，也就是

$$
p > \frac{a}{a+b}
$$

| $a$（左） | $b$（右） | 靠右要超過 |
| ---: | ---: | ---: |
| 1 | 1 | 50% |
| 1 | 3 | 25% |
| 1 | 9 | 10% |

即使靠右好 9 倍，只要靠右的人不到一成，每個人仍然會選靠左。較好的選擇可能永遠等不到足夠的人，這稱為**鎖定**（lock-in）。

## 怎麼離開舊的均衡？

| 做法 | 原理 | 例子 |
| --- | --- | --- |
| 全體同時改變 | 直接跳到另一個均衡 | 瑞典 1967 年 |
| 提高新選擇的好處 | 讓臨界點降低 | 補貼新規格 |
| 讓兩者相容 | 降低不一致的代價 | 轉接頭 |
| 從小群體開始 | 在內部先超過臨界點 | 社群內部採用新工具 |

交通不能慢慢改，因為只有一部分人換邊時最危險。

# 程式實作 {#implementation level=5}

## 臨界點與鄰國模型

`neighbours` 是[[graph|相鄰串列]]，每條邊界要在兩國各寫一次。

```cpp
#include <vector>

// 靠右的人要超過多少比例，靠右才划算；left、right 是大家同側時的好處
double tippingPoint(double left, double right) { return left / (left + right); }

// 相鄰卻不同側的邊界數
int conflicts(const std::vector<std::vector<int>>& neighbours, const std::vector<bool>& right) {
    int count = 0;
    for (std::size_t a = 0; a < right.size(); ++a)
        for (int b : neighbours[a]) count += a < std::size_t(b) && right[a] != right[b];
    return count;
}

// 輪流改成多數鄰居的那一側，直到沒有人想改；回傳改變的次數
int settle(const std::vector<std::vector<int>>& neighbours, std::vector<bool>& right) {
    int switches = 0;
    for (bool changed = true; changed;) {
        changed = false;
        for (std::size_t a = 0; a < right.size(); ++a) {
            std::size_t differ = 0;
            for (int b : neighbours[a]) differ += right[a] != right[b];
            if (differ * 2 <= neighbours[a].size()) continue;   // 平手就維持現狀
            right[a] = !right[a];
            changed = true;
            ++switches;
        }
    }
    return switches;
}
```

```python
def tipping_point(left, right):
    """靠右的人要超過多少比例，靠右才划算；參數是大家同側時的好處"""
    return left / (left + right)


def conflicts(neighbours, side):
    """相鄰卻不同側的邊界數"""
    return sum(side[a] != side[b] for a in neighbours for b in neighbours[a]) // 2


def settle(neighbours, side):
    """輪流改成多數鄰居的那一側，直到沒有人想改；回傳 (結果, 改變的次數)"""
    side, switches, changed = dict(side), 0, True
    while changed:
        changed = False
        for a in neighbours:
            differ = sum(side[a] != side[b] for b in neighbours[a])
            if differ * 2 > len(neighbours[a]):   # 平手就維持現狀
                side[a] = 'right' if side[a] == 'left' else 'left'
                switches, changed = switches + 1, True
    return side, switches


print(tipping_point(1, 1), tipping_point(1, 3))   # 0.5 0.25
```

```javascript
// 靠右的人要超過多少比例，靠右才划算；參數是大家同側時的好處
const tippingPoint = (left, right) => left / (left + right)

// 相鄰卻不同側的邊界數
function conflicts(neighbours, side) {
  let count = 0
  for (const [a, list] of Object.entries(neighbours)) for (const b of list) if (side[a] !== side[b]) count++
  return count / 2
}

// 輪流改成多數鄰居的那一側，直到沒有人想改；回傳 [結果, 改變的次數]
function settle(neighbours, start) {
  const side = { ...start }
  let switches = 0
  for (let changed = true; changed;) {
    changed = false
    for (const [a, list] of Object.entries(neighbours)) {
      const differ = list.filter((b) => side[a] !== side[b]).length
      if (differ * 2 <= list.length) continue   // 平手就維持現狀
      side[a] = side[a] === 'left' ? 'right' : 'left'
      changed = true
      switches++
    }
  }
  return [side, switches]
}
```

## 輸入與輸出

| 呼叫 | 結果 |
| --- | --- |
| `tippingPoint(1, 1)` | 0.5 |
| `tippingPoint(1, 3)` | 0.25 |
| 上面四國範例的 `conflicts` | 3 |
| 上面四國範例的 `settle` | 全部靠右，改變 1 次 |

## 常見錯誤

1. **讓所有國家同時更新。** 兩個相鄰但不同側的國家會同時互換，永遠無法一致，就像走廊上的兩個人。輪流更新才能保證停止。
2. **平手時也改變。** 不一致的總數沒有減少，可能無止境地來回。
3. **把模型當成預測。** 它只考慮鄰國，沒有考慮成本與歷史。

# 延伸學習 {#beyond level=6}

## 案例：瑞典的 H 日

瑞典原本靠左，但有陸地邊界的挪威與芬蘭都靠右，而且國內約九成的車是左駕，適合靠右行駛。

1955 年公投時，83% 的人反對改變。國會仍在 1963 年通過，經過四年準備，在 **1967 年 9 月 3 日**清晨全國同時換邊。約 35 萬個標誌需要更換。

換邊後事故一度減少，但效果沒有持續：到 1969 年，事故率已回到先前的水準。

| 賽局的概念 | 在瑞典的樣子 |
| --- | --- |
| 舊均衡很穩定 | 公投有 83% 反對 |
| 鄰居帶來壓力 | 相鄰的國家都靠右 |
| 必須同時改變 | 一天之內全國換邊 |
| 慣例只在內部重要 | [[traffic-se|瑞典]]的火車至今仍靠左 |

其他換邊的例子還有 1945 年的阿根廷與烏拉圭、1968 年的冰島。2009 年薩摩亞則反過來由右改左，目的之一是能進口澳洲、紐西蘭與日本較便宜的車。

## 常見迷思

**「靠左的國家都曾是英國殖民地。」** 許多是，但日本、泰國與印尼不是。

**「靠右比較安全。」** 瑞典的經驗並不支持換邊會長期降低事故。影響安全的主要是道路、車輛與駕駛行為。

**「慣例能留下來，代表它是最好的。」** 它只代表大家都在用。

## 相似賽局比較

| 賽局 | 利益 | 困難在哪裡 | 例子 |
| --- | --- | --- | --- |
| 協調賽局 | 一致 | 選哪一個 | 行駛方向 |
| 囚徒困境 | 部分衝突 | 各自理性，結果對大家都差 | 過度捕撈 |
| 零和賽局 | 完全相反 | 預測對手 | [[minimax|棋類遊戲]] |

## 在本站繼續探索

1. 在交通圖鑑的地圖拖動年份，找出 1967 年變色的國家。
2. 切換到鐵道主題，看哪些國家的火車與汽車靠不同邊。
3. 在世界歷史博物館打開[[british-empire|大英帝國]]，和上面的行駛方向地圖比較。

## 接下來可以讀什麼？

- [[graph|圖與它的表示法]]：把鄰國關係存進電腦。
- [[minimax|Minimax]]：當對手想讓你輸的時候。
