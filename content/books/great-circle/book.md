---
id: great-circle
slug: great-circle
title: 地球上最短的路
englishTitle: "Great-Circle Distance"
type: concept
collectionIds: [algorithm]
categoryIds: [algorithm/computational-geometry]
tags: [大圓航線, 球面幾何, 距離, 航海]
difficulty: intermediate
summary: 大圓航線與運河的價值。為什麼從倫敦飛東京要往北繞？這本書推導球面上的最短距離，再用它計算蘇伊士與巴拿馬運河各省下多少路。
coreIdea: 球面上最短的路，是用一個通過球心的平面切出來的弧；地圖上的直線通常不是它。
cover: { motif: graph/network, palette: sky }
metadata:
  timeComplexity: { best: 'O(1)', average: 'O(1)', worst: 'O(1)' }
  spaceComplexity: 'O(1)'
  complexityAssumptions: 計算兩點之間的距離；經過 n 個點的路線是 O(n)。
  applications: [航空與航海, 找出附近的地點, 路徑搜尋的估計值, 估算航線長度]
  constraints: [把地球當成正球體，與真實距離最多約差 0.5%, 沒有考慮陸地、風與洋流]
  implementations: [cpp, python, javascript]
relationships:
  - { type: related, targetId: map-projections, note: 說明為什麼地圖上的直線會騙人 }
  - { type: used-by, targetId: a-star-search, note: 大圓距離不會高估，適合當作估計值 }
  - { type: related, targetId: dijkstra, note: 有陸地阻擋時，改在航點組成的圖上找最短路 }
  - { type: application, targetId: suez-canal, note: 歐洲到印度不必再繞過非洲 }
  - { type: application, targetId: panama-canal, note: 美國東西岸之間不必再繞過南美洲 }
  - { type: related, targetId: da-gama-route, note: 運河出現之前通往印度的航線 }
references:
  - { title: 'Map projections: A working manual', authors: John P. Snyder, year: 1987, source: 'U.S. Geological Survey Professional Paper 1395', url: 'https://doi.org/10.3133/pp1395', verified: true }
  - { title: Direct and inverse solutions of geodesics on the ellipsoid with application of nested equations, authors: T. Vincenty, year: 1975, source: 'Survey Review 23(176), 88–93', url: 'https://doi.org/10.1179/sre.1975.23.176.88', verified: true }
  - { title: Algorithms for geodesics, authors: Charles F. F. Karney, year: 2013, source: 'Journal of Geodesy 87(1), 43–55', url: 'https://doi.org/10.1007/s00190-012-0578-z', verified: true }
  - { title: A note on two problems in connexion with graphs, authors: E. W. Dijkstra, year: 1959, source: 'Numerische Mathematik 1, 269–271', url: 'https://doi.org/10.1007/BF01386390', verified: true }
status: published
createdAt: 2026-12-28
updatedAt: 2026-12-28
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

拿一條線在地球儀上拉緊，連接兩座城市，線的位置就是最短的路。它是**大圓**的一段：通過球心的平面，把球切成相等的兩半時留下的圓。

## 為什麼需要它？

倫敦到東京，兩地的緯度都在中緯度，直覺會覺得應該往東直飛。實際上最短的路要先往北，經過西伯利亞上空：

```map-figure
path -0.46,51.47 140.39,35.77 | 倫敦到東京：彎的那條比較短
```

| 走法 | 距離 |
| --- | ---: |
| 大圓航線 | 約 9,590 公里 |
| 固定羅盤方向 | 約 11,370 公里 |

地圖上看起來繞路的那條，其實短了約 1,800 公里。

## 重點摘要

- 赤道與每一條經線都是大圓；赤道以外的緯線不是。
- 兩點越遠、緯度越高，大圓與地圖直線的差別越大。
- 計算只需要幾個三角函數，時間是 $O(1)$。

# 建立直覺 {#intuition level=2}

## 為什麼不沿著緯線走？

想像站在離北極點只有 10 公尺的地方，要到極點另一側 10 公尺處。沿著緯線要繞半圈，大約 31 公尺；直接穿過極點只要 20 公尺。

緯線越靠近極點，圈子越小、彎得越厲害。沿著它走，等於一直在轉彎。

## 為什麼是「大」圓？

同樣連接兩點，圓越大，弧就越平、越接近直線。球面上能畫出的最大的圓，就是圓心與球心重合的那種，所以它的弧最短。

## 一步步想到公式

1. 兩點與球心連線，會形成一個夾角 $\theta$。
2. 弧長等於半徑乘以夾角：$d = R\theta$。
3. 所以問題變成：已知兩點的經緯度，夾角是多少？

# 運作原理 {#how-it-works level=3}

## haversine 公式

設兩點的緯度是 $\varphi_1$、$\varphi_2$，緯度差 $\Delta\varphi$，經度差 $\Delta\lambda$：

$$
h = \sin^2\frac{\Delta\varphi}{2} + \cos\varphi_1\cos\varphi_2\sin^2\frac{\Delta\lambda}{2},
\qquad d = 2R\arcsin\sqrt{h}
$$

## 逐步範例：倫敦到東京

| 步驟 | 數值（約） |
| --- | ---: |
| $\Delta\varphi = 35.77° - 51.47°$ | $-15.70°$ |
| $\Delta\lambda = 140.39° + 0.46°$ | $140.85°$ |
| $h$ | $0.467$ |
| 夾角 $2\arcsin\sqrt{h}$ | $86.3°$ |
| 距離 | 9,591 公里 |

## 有陸地擋住時怎麼辦？

船不能穿過非洲。做法是在海上選一些**航點**，把看得到彼此的航點連起來，邊長就是大圓距離，再用 [[dijkstra|Dijkstra]] 或 [[a-star-search|A*]] 找最短路。

運河的意義，就是在這張圖上**多加一條邊**：

```mermaid
flowchart TD
  A["多佛"] --> B["直布羅陀"]
  B --> C["塞得港"]
  C -->|"蘇伊士運河"| D["紅海"]
  D --> E["孟買"]
  A --> F["好望角"]
  F --> E
```

## 運河省下多少？

以書中的函式，把十多個航點之間的大圓距離相加：

| 航程 | 繞過大陸 | 經過運河 | 縮短 |
| --- | ---: | ---: | ---: |
| 多佛到孟買 | 約 20,000 公里 | 約 11,500 公里（[[suez-canal|蘇伊士]]） | 42% |
| 紐約到舊金山 | 約 24,800 公里 | 約 9,700 公里（[[panama-canal|巴拿馬]]） | 61% |

航點是為了示範而選的，實際航程會依航道、天氣與船型而不同，但比例相當接近。

# 深入分析 {#deep-dive level=4}

## 推導

以球心為原點，兩點的單位向量是

$$
\mathbf{u}_i = (\cos\varphi_i\cos\lambda_i,\ \cos\varphi_i\sin\lambda_i,\ \sin\varphi_i)
$$

兩點的**直線**距離（穿過地球內部）平方為

$$
\lVert\mathbf{u}_1 - \mathbf{u}_2\rVert^2 = 2 - 2\cos\theta = 4\sin^2\frac{\theta}{2}
$$

所以 $\sin^2(\theta/2)$ 是直線距離平方的四分之一。把座標代入並整理，正好得到 $h$，於是 $\theta = 2\arcsin\sqrt{h}$。

## 為什麼不直接用餘弦？

由內積可以得到較短的公式：

$$
\cos\theta = \sin\varphi_1\sin\varphi_2 + \cos\varphi_1\cos\varphi_2\cos\Delta\lambda
$$

但兩點很近時 $\cos\theta$ 非常接近 1，電腦只能保留有限的位數，微小的差別會被捨去。相距 1 公尺時，$1 - \cos\theta$ 大約只有 $10^{-14}$，已接近雙精度浮點數的極限。haversine 直接計算小的數值，沒有這個問題。

## 為什麼大圓一定最短？

把起點轉到北極（旋轉不改變距離），終點在緯度 $\varphi$。任何路徑的每一小段都可以分成沿經線與沿緯線兩部分：

$$
ds = R\sqrt{d\varphi^2 + \cos^2\varphi\,d\lambda^2} \ \ge\ R\,\lvert d\varphi\rvert
$$

全程加總，長度至少是 $R$ 乘以總共要走的緯度差；只有經度完全不變時才等於它。經線正是大圓，所以沒有更短的路。

## 作為估計值

[[a-star-search|A*]] 要求估計值不能高估剩餘距離。大圓是球面上所有路徑的下限，任何真實道路都不會更短，所以符合條件。

## 誤差與 Edge Cases

| 情況 | 會發生什麼 |
| --- | --- |
| 需要公尺級的精確度 | 地球略扁，改用 Vincenty 或 Karney 的橢球體算法 |
| 兩點正好在地球兩端 | 有無限多條一樣短的路，中途點無法決定 |
| 兩點相同 | 夾角為 0，計算中途點時會除以 0 |
| 跨越 180 度經線 | 公式不受影響，但畫在地圖上要切開 |

# 程式實作 {#implementation level=5}

## 距離、中途點與路線長度

```cpp
#include <algorithm>
#include <cmath>
#include <vector>

struct Point { double lon, lat; };                // 度
const double R = 6371.0088;                       // 地球平均半徑，公里
const double RAD = std::acos(-1.0) / 180;

// 球面上兩點的最短距離（haversine 公式）
double distance(Point a, Point b) {
    double p = std::sin((b.lat - a.lat) * RAD / 2), q = std::sin((b.lon - a.lon) * RAD / 2);
    double h = p * p + std::cos(a.lat * RAD) * std::cos(b.lat * RAD) * q * q;
    return 2 * R * std::asin(std::min(1.0, std::sqrt(h)));
}

// 大圓上的中途點，t 由 0 到 1
Point along(Point a, Point b, double t) {
    double angle = distance(a, b) / R;
    if (angle == 0) return a;
    double u = std::sin((1 - t) * angle) / std::sin(angle), v = std::sin(t * angle) / std::sin(angle);
    double x = u * std::cos(a.lat * RAD) * std::cos(a.lon * RAD) + v * std::cos(b.lat * RAD) * std::cos(b.lon * RAD);
    double y = u * std::cos(a.lat * RAD) * std::sin(a.lon * RAD) + v * std::cos(b.lat * RAD) * std::sin(b.lon * RAD);
    double z = u * std::sin(a.lat * RAD) + v * std::sin(b.lat * RAD);
    return {std::atan2(y, x) / RAD, std::atan2(z, std::hypot(x, y)) / RAD};
}

// 依序經過各點的總長
double length(const std::vector<Point>& route) {
    double sum = 0;
    for (std::size_t i = 1; i < route.size(); ++i) sum += distance(route[i - 1], route[i]);
    return sum;
}
```

```python
from math import asin, atan2, cos, degrees, hypot, radians, sin, sqrt

R = 6371.0088   # 地球平均半徑，公里


def distance(a, b):
    """球面上兩點的最短距離（haversine 公式）；點是 (經度, 緯度)"""
    (lon1, lat1), (lon2, lat2) = [(radians(x), radians(y)) for x, y in (a, b)]
    h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    return 2 * R * asin(min(1, sqrt(h)))


def along(a, b, t):
    """大圓上的中途點，t 由 0 到 1"""
    angle = distance(a, b) / R
    if angle == 0:
        return a
    u, v = sin((1 - t) * angle) / sin(angle), sin(t * angle) / sin(angle)
    (lon1, lat1), (lon2, lat2) = [(radians(x), radians(y)) for x, y in (a, b)]
    x = u * cos(lat1) * cos(lon1) + v * cos(lat2) * cos(lon2)
    y = u * cos(lat1) * sin(lon1) + v * cos(lat2) * sin(lon2)
    z = u * sin(lat1) + v * sin(lat2)
    return degrees(atan2(y, x)), degrees(atan2(z, hypot(x, y)))


def length(route):
    """依序經過各點的總長"""
    return sum(distance(a, b) for a, b in zip(route, route[1:]))


london, tokyo = (-0.46, 51.47), (140.39, 35.77)
print(round(distance(london, tokyo)))   # 9591
```

```javascript
const R = 6371.0088   // 地球平均半徑，公里
const RAD = Math.PI / 180

// 球面上兩點的最短距離（haversine 公式）；點是 [經度, 緯度]
function distance([lon1, lat1], [lon2, lat2]) {
  const h = Math.sin((lat2 - lat1) * RAD / 2) ** 2
    + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin((lon2 - lon1) * RAD / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

// 大圓上的中途點，t 由 0 到 1
function along(a, b, t) {
  const angle = distance(a, b) / R
  if (angle === 0) return a
  const u = Math.sin((1 - t) * angle) / Math.sin(angle)
  const v = Math.sin(t * angle) / Math.sin(angle)
  const vector = ([lon, lat]) => [
    Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)]
  const end = vector(b)
  const [x, y, z] = vector(a).map((value, i) => u * value + v * end[i])
  return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD]
}

// 依序經過各點的總長
const length = (route) => route.slice(1).reduce((sum, point, i) => sum + distance(route[i], point), 0)
```

## 輸入與輸出

| 呼叫 | 結果（約） |
| --- | ---: |
| 倫敦到東京的 `distance` | 9,591 公里 |
| 倫敦到東京的 `along`，`t = 0.5` | 東經 90.2°，北緯 69.5° |
| 北緯 60 度、經度相差 180 度的兩點 | 6,672 公里 |

中途點在北緯 69.5 度，比起點和終點都更靠北。

## 常見錯誤

1. **經度與緯度的順序弄反。** 有些系統寫緯度在前，有些寫經度在前，使用前一定要確認。
2. **忘記把度換成弧度。**
3. **直接對經緯度套用畢氏定理。** 一度經度的長度隨緯度改變，北緯 60 度時只有赤道的一半。
4. **沒有把 $\sqrt{h}$ 限制在 1 以內。** 捨入誤差可能讓它略大於 1，反正弦就會失敗。

# 延伸學習 {#beyond level=6}

## 為什麼飛機不一定照著飛？

大圓只是距離最短。實際航線還要考慮高空的風、領空限制、機場位置與緊急降落的地點。順風時多繞一點路，反而更快也更省油。

## 為什麼早期的船也不照著走？

沿大圓航行時，羅盤方向會一直改變。沒有衛星定位的時代，維持固定方向比較可靠，這就是[[map-projections|麥卡托地圖]]受歡迎的原因。帆船還必須配合風向：[[manila-galleon-route|馬尼拉大帆船]]返回美洲時先向北航行，是為了找到西風。

## 在本站繼續探索

1. 在世界歷史博物館打開[[da-gama-route|達伽馬的航線]]。它必須繞過好望角；三百多年後，[[opening-of-suez-canal|蘇伊士運河通航]]才改變這件事。
2. 打開[[magellan-route|麥哲倫與埃爾卡諾的環球路線]]。把本站標出的停靠點之間的大圓距離相加，大約是 58,600 公里，比赤道一圈長了將近一半。
3. 在景觀地圖比較[[suez-canal|蘇伊士運河]]與[[panama-canal|巴拿馬運河]]：一條沒有船閘，另一條要把船抬高約 26 公尺。

## 相似方法比較

| 方法 | 地球的形狀 | 精確度 | 速度 |
| --- | --- | --- | --- |
| 畢氏定理 | 平面 | 只適合很小的範圍 | 最快 |
| haversine | 正球體 | 誤差最多約 0.5% | 快 |
| Vincenty | 橢球體 | 公分以下，但兩點接近地球兩端時可能不收斂 | 較慢 |
| Karney | 橢球體 | 接近浮點數的極限，任何兩點都能計算 | 較慢 |

## 接下來可以讀什麼？

- [[map-projections|為什麼地圖都在騙你？]]：直線為什麼會變彎。
- [[a-star-search|A* 搜尋]]：把距離變成搜尋的指引。
