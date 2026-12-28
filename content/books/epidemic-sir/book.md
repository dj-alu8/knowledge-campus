---
id: epidemic-sir
slug: epidemic-sir
title: 瘟疫如何蔓延？
englishTitle: "How Epidemics Spread: The SIR Model"
type: concept
collectionIds: [mathematics]
categoryIds: [mathematics/modeling]
tags: [SIR 模型, 數學建模, 微分方程, 流行病]
difficulty: intermediate
summary: SIR 模型與數值模擬。把人分成三群，用兩條規則就能重現疫情的興起與消退。這本書說明 R₀ 的意義、為什麼疫情會自己停下來，以及把模型套到黑死病時該小心什麼。
coreIdea: 疫情的成長取決於「每個病人平均傳給幾個人」；當還沒感染過的人變少，它就會自己慢下來。
cover: { motif: math/growth, palette: terracotta }
metadata:
  applications: [理解疫情曲線, 估計免疫門檻, 謠言與資訊的傳播, 電腦病毒的擴散]
  constraints: [假設每個人遇到其他人的機會相同, 書中的曲線是示意模擬，不是任何真實疫情的重建]
  implementations: [cpp, python, javascript]
relationships:
  - { type: application, targetId: black-death, note: 傳播方式仍有爭論，正好說明模型的假設有多重要 }
  - { type: related, targetId: plague-of-justinian, note: 首次有記錄的鼠疫大流行，影響程度仍有爭議 }
  - { type: related, targetId: silk-road, note: 疫情沿著人與貨物移動的網路擴散 }
  - { type: related, targetId: bfs, note: 在接觸網路上一圈一圈向外擴散 }
  - { type: related, targetId: gradient-descent, note: 同樣用許多小步逼近連續的變化 }
  - { type: related, targetId: graph, note: 用邊表示誰會接觸到誰 }
references:
  - { title: A contribution to the mathematical theory of epidemics, authors: 'W. O. Kermack, A. G. McKendrick', year: 1927, source: 'Proceedings of the Royal Society of London. Series A 115(772), 700–721', url: 'https://doi.org/10.1098/rspa.1927.0118', verified: true }
  - { title: The Mathematics of Infectious Diseases, authors: Herbert W. Hethcote, year: 2000, source: 'SIAM Review 42(4), 599–653', url: 'https://doi.org/10.1137/S0036144500371907', verified: true }
  - { title: On the definition and the computation of the basic reproduction ratio R0 in models for infectious diseases in heterogeneous populations, authors: 'O. Diekmann, J. A. P. Heesterbeek, J. A. J. Metz', year: 1990, source: 'Journal of Mathematical Biology 28(4)', url: 'https://doi.org/10.1007/BF00178324', verified: true }
  - { title: Human ectoparasites and the spread of plague in Europe during the Second Pandemic, authors: Katharine R. Dean et al., year: 2018, source: 'Proceedings of the National Academy of Sciences 115(6), 1304–1309', url: 'https://doi.org/10.1073/pnas.1715640115', verified: true }
  - { title: The source of the Black Death in fourteenth-century central Eurasia, authors: Maria A. Spyrou et al., year: 2022, source: 'Nature 606, 718–724', url: 'https://doi.org/10.1038/s41586-022-04800-3', verified: true }
status: published
createdAt: 2026-12-28
updatedAt: 2026-12-28
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

SIR 模型把所有人分成三群，看人數如何隨時間移動：

```mermaid
flowchart LR
  S["易感 S：還沒感染過"] -->|"被傳染"| I["感染 I：能傳給別人"]
  I -->|"康復或死亡"| R["移除 R：不再傳播"]
```

## 解決什麼問題？

疫情一開始成長得很慢，然後突然暴增，最後又消退。這條曲線不需要任何人刻意安排，兩條規則就會自然產生。

## 簡單範例

每個病人平均傳染 2 個人（$R_0 = 2$），感染期 10 天，一開始每一萬人有 1 位病人：

- 第 91 天達到高峰，約 15% 的人同時感染。
- 結束時，約 80% 的人曾被感染。
- 仍有約 20% 的人從頭到尾沒有感染。

## 重點摘要

- $R_0 > 1$ 時疫情會擴大，$R_0 < 1$ 時會消失。
- 疫情消退，是因為病人越來越難遇到還沒感染過的人。
- 模型用來理解規律，不是用來精準預測。

# 建立直覺 {#intuition level=2}

## 為什麼會先慢後快？

1 個人傳 2 個，2 個傳 4 個，4 個傳 8 個。前幾輪看起來微不足道，十輪之後就是 1,024 人。成長的速度與目前的病人數成正比，這稱為**指數成長**。

人很不擅長憑直覺判斷指數成長：病人數每隔固定的時間就加倍，等到明顯看得出來時，往往只剩下幾次加倍就到高峰。

## 為什麼又會停？

指數成長不可能永遠持續，因為人數有限。當一半的人已經感染過，病人遇到的每兩個人裡，只剩一個能被傳染，實際傳出去的人數就減半。

這像森林大火：火勢會停，不是火變弱了，而是附近沒有還沒燒過的樹。

## 三群人的變化

```line-chart
x: 天數 | 0 10 20 30 40 50 60 70 80 90 100 110 120 130 140 150 160 170 180 190 200
y: 人口比例（%）
易感: 100 100 99.9 99.6 98.9 97.2 92.8 83.5 68.2 51.2 38.1 30.1 25.6 23.2 21.9 21.2 20.8 20.6 20.5 20.4 20.4
感染: 0 0 0.1 0.2 0.5 1.4 3.5 7.5 12.7 15.3 13.6 9.8 6.3 3.8 2.2 1.2 0.7 0.4 0.2 0.1 0.1
移除: 0 0 0.1 0.2 0.5 1.4 3.7 9 19.1 33.5 48.3 60.1 68.1 73 75.9 77.6 78.5 79 79.3 79.5 79.6
note: 示意模擬：R₀ = 2，感染期 10 天，不是真實疫情
```

前 40 天看起來幾乎沒有事情發生。

# 運作原理 {#how-it-works level=3}

## 兩條規則

設 $S$、$I$、$R$ 是三群人占的比例，總和為 1：

1. **傳染**：感染者每天接觸別人，對方是易感者才會傳染。新增人數與 $S \times I$ 成正比，比例常數是 $\beta$。
2. **移除**：每天有固定比例 $\gamma$ 的感染者康復或死亡。感染期平均是 $1/\gamma$ 天。

寫成微分方程：

$$
\frac{dS}{dt} = -\beta S I, \qquad
\frac{dI}{dt} = \beta S I - \gamma I, \qquad
\frac{dR}{dt} = \gamma I
$$

## R₀ 是什麼？

一位病人每天傳染 $\beta$ 人，持續 $1/\gamma$ 天，所以在大家都是易感者時，總共傳染

$$
R_0 = \frac{\beta}{\gamma}
$$

## 讓電腦一步步算

把一天切成許多小段，每一小段套用一次規則。下面以 $\beta = 0.2$、$\gamma = 0.1$ 為例，為了容易驗算，把一整天當成一步，並假設已有 10% 的人感染：

| 項目 | 計算 | 結果 |
| --- | --- | ---: |
| 新感染 | $0.2 \times 0.9 \times 0.1$ | 0.018 |
| 移除 | $0.1 \times 0.1$ | 0.010 |
| 隔天的 $S$ | $0.9 - 0.018$ | 0.882 |
| 隔天的 $I$ | $0.1 + 0.018 - 0.010$ | 0.108 |

這個做法稱為**歐拉法**。每一步越小，結果越接近真正的曲線。

## 改變 R₀ 會怎樣？

```line-chart
x: 天數 | 0 10 20 30 40 50 60 70 80 90 100 110 120 130 140 150 160 170 180 190 200 210 220 230 240
y: 同時感染的比例（%）
R₀ = 1.5: 0 0 0 0 0.1 0.1 0.2 0.3 0.5 0.8 1.3 2 2.9 4 5.1 6 6.3 6.1 5.4 4.4 3.5 2.6 1.9 1.4 1
R₀ = 2: 0 0 0.1 0.2 0.5 1.4 3.5 7.5 12.7 15.3 13.6 9.8 6.3 3.8 2.2 1.2 0.7 0.4 0.2 0.1 0.1 0 0 0 0
R₀ = 3: 0 0.1 0.5 3.7 17.4 30.1 21.6 11.2 5.2 2.4 1.1 0.5 0.2 0.1 0 0 0 0 0 0 0 0 0 0 0
note: 示意模擬：感染期都是 10 天
```

$R_0$ 由 3 降到 1.5，高峰從 30% 降到約 6%，也延後了一百多天。這就是「壓平曲線」的意思：即使沒有消滅疫情，也能避免所有人在同一時間生病。

# 深入分析 {#deep-dive level=4}

## 門檻從哪裡來？

把感染人數的變化改寫成

$$
\frac{dI}{dt} = \gamma I\,(R_0 S - 1)
$$

$\gamma I$ 一定是正的，所以正負號完全由 $R_0 S$ 決定：

- $R_0 S > 1$：感染人數上升。
- $R_0 S = 1$：正好是高峰。
- $R_0 S < 1$：下降。

## 群體免疫門檻

要讓疫情一開始就無法擴大，必須 $R_0 S < 1$，也就是有免疫力的人至少占

$$
1 - \frac{1}{R_0}
$$

| $R_0$ | 門檻 | 自然流行後，總共感染 |
| ---: | ---: | ---: |
| 1.5 | 33% | 58% |
| 2 | 50% | 80% |
| 3 | 67% | 94% |

右欄比門檻高很多，因為到達門檻時只是**開始**下降，當時的大量病人還會繼續傳染一段時間。

## 為什麼總會有人沒感染？

把前兩條方程式中的 $dS$ 除以 $dR$，得到 $dS/dR = -R_0 S$，所以 $S = S_0 e^{-R_0 R}$。疫情結束時 $I = 0$，設最後感染過的比例為 $z$，且一開始幾乎所有人都是易感者，則

$$
1 - z = e^{-R_0 z}
$$

右邊永遠大於 0，所以 $z$ 永遠小於 1：疫情會因為病人用完而停止，不是因為易感者用完。

## 模型的假設

| 假設 | 現實 | 影響 |
| --- | --- | --- |
| 每個人互相接觸的機會相同 | 人有家庭、學校與城市 | 真實的疫情常一波一波，各地時間不同 |
| 感染後立刻能傳染 | 常有潛伏期 | 加入一群「潛伏者」，成為 SEIR 模型 |
| 感染後不會再感染 | 免疫可能消退 | 可能反覆流行 |
| 行為不會改變 | 人會避開病人 | 高峰通常比模型低 |

# 程式實作 {#implementation level=5}

## 模擬與最終規模

`simulate` 用歐拉法逐步計算，`finalSize` 反覆代入上面的方程式求出 $z$。兩種方法互相獨立，可以彼此驗證。

```cpp
#include <cmath>
#include <vector>

struct State { double s, i, r; };   // 易感、感染、移除的人口比例

// 每天記錄一次；beta 是傳染率，gamma 是移除率（感染期的倒數）
std::vector<State> simulate(double beta, double gamma, int days, double infected = 1e-4, int steps = 100) {
    State now{1 - infected, infected, 0};
    std::vector<State> out{now};
    const double dt = 1.0 / steps;
    for (int day = 0; day < days; ++day) {
        for (int k = 0; k < steps; ++k) {
            double caught = beta * now.s * now.i * dt, removed = gamma * now.i * dt;
            now = {now.s - caught, now.i + caught - removed, now.r + removed};
        }
        out.push_back(now);
    }
    return out;
}

// 最後總共有多少比例的人被感染過：反覆代入 z = 1 - e^(-R0 z)
double finalSize(double r0) {
    double z = 1;
    for (int k = 0; k < 10000; ++k) z = 1 - std::exp(-r0 * z);
    return z;
}
```

```python
from math import exp


def simulate(beta, gamma, days, infected=1e-4, steps=100):
    """每天記錄一次 (易感, 感染, 移除)；beta 是傳染率，gamma 是移除率（感染期的倒數）"""
    s, i, r = 1 - infected, infected, 0.0
    out, dt = [(s, i, r)], 1 / steps
    for _ in range(days):
        for _ in range(steps):
            caught, removed = beta * s * i * dt, gamma * i * dt
            s, i, r = s - caught, i + caught - removed, r + removed
        out.append((s, i, r))
    return out


def final_size(r0):
    """最後總共有多少比例的人被感染過：反覆代入 z = 1 - e^(-R0 z)"""
    z = 1.0
    for _ in range(10000):
        z = 1 - exp(-r0 * z)
    return z


run = simulate(0.2, 0.1, 400)
peak = max(range(len(run)), key=lambda day: run[day][1])
print(peak, round(run[peak][1], 3), round(run[-1][2], 3), round(final_size(2), 3))   # 91 0.153 0.797 0.797
```

```javascript
// 每天記錄一次 [易感, 感染, 移除]；beta 是傳染率，gamma 是移除率（感染期的倒數）
function simulate(beta, gamma, days, infected = 1e-4, steps = 100) {
  let [s, i, r] = [1 - infected, infected, 0]
  const out = [[s, i, r]]
  for (let day = 0; day < days; day++) {
    for (let k = 0; k < steps; k++) {
      const caught = (beta * s * i) / steps
      const removed = (gamma * i) / steps
      s -= caught
      i += caught - removed
      r += removed
    }
    out.push([s, i, r])
  }
  return out
}

// 最後總共有多少比例的人被感染過：反覆代入 z = 1 - e^(-R0 z)
function finalSize(r0) {
  let z = 1
  for (let k = 0; k < 10000; k++) z = 1 - Math.exp(-r0 * z)
  return z
}
```

## 輸入與輸出

| 項目 | 結果 |
| --- | ---: |
| `simulate(0.2, 0.1, 400)` 的高峰 | 第 91 天，15.3% |
| 第 400 天的移除比例 | 79.7% |
| `finalSize(2)` | 79.7% |
| `finalSize(0.9)` | 0% |

## 常見錯誤

1. **每一步太大。** 可能讓比例變成負數，或讓高峰失真。把步數加倍，結果幾乎不變才可信。
2. **先更新 $S$，再用新的 $S$ 計算感染人數。** 三個數字要用同一時刻的舊值計算。
3. **把 $R_0$ 當成速度。** 它是總共傳染幾個人，不是每天幾個人。兩種疾病 $R_0$ 相同，感染期短的擴散得比較快。
4. **把比例與人數混用。** 使用人數時，傳染項要除以總人口。

# 延伸學習 {#beyond level=6}

## 案例：黑死病能套用這個模型嗎？

[[black-death|黑死病]]在 1347 年由船隻傳到地中海港口，之後數年間遍及歐洲。直接套用 SIR 會遇到問題：

- **傳播方式不同。** 鼠疫主要經由跳蚤叮咬傳播，肺鼠疫才會直接在人與人之間傳染。SIR 假設的是直接傳染。
- **究竟是誰在傳播，仍有爭論。** 傳統的看法是老鼠與鼠蚤；2018 年的一項研究比較了幾種模型與當時的死亡紀錄，認為人類身上的跳蚤與體蝨更符合疫情的速度。
- **資料不完整。** 中世紀的死亡人數多為估計。

這正是模型的用處：**比較不同的假設會產生什麼曲線，看哪一種更接近紀錄。** 所以本書沒有替黑死病標出 $R_0$。

[[plague-of-justinian|查士丁尼瘟疫]]的情況更不確定，連死亡規模都還有爭議。

## 疫情如何跨越城市？

城市之間不是均勻混合，而是一張網路。疫情沿著邊擴散，很像[[bfs|廣度優先搜尋]]一圈一圈向外。[[silk-road|絲綢之路]]與[[maritime-silk-road|印度洋海上貿易]]連接了遙遠的城市，也讓病原體有了路。2022 年的古代 DNA 研究，把黑死病早期的菌株追溯到今日吉爾吉斯一帶 1338 至 1339 年的墓葬。

## 同一個模型，不同的主題

| 主題 | 易感 | 感染 | 移除 |
| --- | --- | --- | --- |
| 謠言 | 還沒聽過 | 正在轉傳 | 失去興趣 |
| 電腦病毒 | 有漏洞的電腦 | 已中毒 | 已修補 |
| 新產品 | 還沒聽過 | 向朋友推薦 | 不再談論 |

## 接下來可以讀什麼？

- [[black-death|黑死病]]：在世界歷史博物館看當時的經過與影響。
- [[bfs|廣度優先搜尋]]：在網路上逐層擴散。
- [[gradient-descent|梯度下降]]：另一個需要選擇步伐大小的方法。

本書說明的是數學模型，不是醫療或防疫建議。
