---
id: map-projections
slug: map-projections
title: 為什麼地圖都在騙你？
englishTitle: Why Every Map Lies
type: concept
collectionIds: [mathematics]
categoryIds: [mathematics/geometry]
tags: [地圖投影, 幾何, 曲率, 麥卡托, 世界地圖]
difficulty: beginner
summary: 從球面到平面的投影直覺與數學。球面不可能不變形地攤平，所以每張世界地圖都要選擇犧牲什麼。這本書說明三類投影的取捨、算出面積被放大幾倍，並用本站自己的地圖當例子。
coreIdea: 地圖不是畫錯了，而是球面攤不平，每一種投影都必須選擇要保住什麼、犧牲什麼。
cover: { motif: concept, palette: sky }
metadata:
  applications: [選擇合適的世界地圖, 判讀歷史疆界的大小, 網路地圖, 航海與導航]
  constraints: [全書把地球當成正球體，實際的地球略扁, 面積倍率以赤道處為 1]
  implementations: [cpp, python, javascript]
relationships:
  - { type: related, targetId: russian-empire, note: 在高緯度，地圖上看起來比實際大得多 }
  - { type: related, targetId: mali-empire, note: 靠近赤道，幾乎沒有被放大 }
  - { type: related, targetId: svalbard-seed-vault, note: 北緯 78 度，本站景觀地圖上放大最多的景點之一 }
  - { type: related, targetId: age-of-discovery, note: 遠洋航行需要能沿固定羅盤方向前進的地圖 }
  - { type: related, targetId: big-o-notation, note: 同樣是先說清楚「忽略了什麼」才能使用的工具 }
  - { type: related, targetId: great-circle, note: 續篇：計算球面上真正最短的路 }
references:
  - { title: 'Map projections: A working manual', authors: John P. Snyder, year: 1987, source: 'U.S. Geological Survey Professional Paper 1395', url: 'https://doi.org/10.3133/pp1395', verified: true }
  - { title: An album of map projections, authors: 'John P. Snyder, Philip M. Voxland', year: 1989, source: 'U.S. Geological Survey Professional Paper 1453', url: 'https://doi.org/10.3133/pp1453', verified: true }
  - { title: Notes on Cylindrical World Map Projections, authors: O. M. Miller, year: 1942, source: 'Geographical Review 32(3), 424', url: 'https://doi.org/10.2307/210384', verified: true }
  - { title: 'Account of a paper by Prof. Gauss, intitled “Disquisitiones generales circa Superficies Curvas”', year: 1828, source: 'The Philosophical Magazine 3(17), 331–336', url: 'https://doi.org/10.1080/14786442808674658', verified: true }
  - { title: A Polynomial Equation for the Natural Earth Projection, authors: 'Bojan Šavrič, Bernhard Jenny, Tom Patterson, Dušan Petrovič, Lorenz Hurni', year: 2011, source: 'Cartography and Geographic Information Science 38(4), 363–372', url: 'https://doi.org/10.1559/15230406384363', verified: true }
  - { title: The Equal Earth map projection, authors: 'Bojan Šavrič, Tom Patterson, Bernhard Jenny', year: 2018, source: 'International Journal of Geographical Information Science 33(3), 454–465', url: 'https://doi.org/10.1080/13658816.2018.1504949', verified: true }
  - { title: Implications of Web Mercator and Its Use in Online Mapping, authors: 'Sarah E. Battersby, Michael P. Finn, E. Lynn Usery, Kristina H. Yamamoto', year: 2014, source: 'Cartographica 49(2), 85–101', url: 'https://doi.org/10.3138/carto.49.2.2313', verified: true }
  - { title: Rhumb Lines and Map Wars, authors: Mark Monmonier, year: 2004, source: University of Chicago Press, url: 'https://doi.org/10.7208/chicago/9780226534329.001.0001', verified: true }
status: published
createdAt: 2026-12-28
updatedAt: 2026-12-28
lastReviewed: 2026-12-28
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

剝一顆橘子，把皮壓平。它一定會裂開，或是被扯得變形。地球表面也一樣：**球面攤不平**，所以平面的世界地圖一定有某個地方是錯的。

把球面上的位置換算成平面上的位置，這套規則稱為**地圖投影**。

## 為什麼需要它？

格陵蘭與剛果民主共和國的實際面積差不多。但在常見的麥卡托地圖上，格陵蘭看起來大了十幾倍。地圖沒有算錯，它只是選擇保住角度，放棄了面積。

```map-figure
size mercator GRL COD | 麥卡托地圖上的大小
size true GRL COD | 實際大小
```

## 解決什麼問題？

投影不能消除變形，只能決定**變形放在哪裡**：

| 類型 | 保住 | 犧牲 | 代表 |
| --- | --- | --- | --- |
| 等角 | 局部的角度與形狀 | 面積 | 麥卡托 |
| 等積 | 面積的比例 | 形狀 | 高爾-彼得斯 |
| 折衷 | 都不完全保住 | 兩者各犧牲一些 | 羅賓森、Natural Earth、Miller |

## 簡單範例

北緯 60 度的一塊土地，在麥卡托地圖上的面積是赤道同樣大小土地的 **4 倍**。到了北緯 72 度，變成 **10.5 倍**。

## 重點摘要

- 沒有「正確」的世界地圖，只有適不適合用途的地圖。
- 看地圖之前先問：它保住了什麼？
- 本站的地圖用的是 Miller 投影，屬於折衷型，所以高緯度的國家也會偏大。

# 建立直覺 {#intuition level=2}

## 紙可以捲成圓筒，卻包不住球

拿一張紙，可以輕鬆捲成圓筒，攤開後紙上的圖案完全沒有變形。但用同一張紙包一顆球，一定會皺。

差別在於**彎曲的方式**。圓筒只往一個方向彎，沿著長軸仍然是直的；球面在每一點都往兩個方向彎。紙張可以彎，但不能拉長或壓縮，所以做得到前者，做不到後者。

## 住在球面上的螞蟻怎麼發現？

想像一隻只會在表面上爬行、看不到外面的螞蟻。牠從北極點出發，拉一條固定長度的繩子走一圈，量出圓周：

- 在平面上，半徑 5,000 公里的圓，周長是 31,416 公里。
- 在地球上，同樣從北極拉出 5,000 公里，繞一圈只有大約 28,289 公里，少了 10%。

螞蟻不必離開地面，就知道自己不在平面上。這就是高斯在 1827 年證明的**絕妙定理**的直覺：曲率是表面自己的性質，只要在表面上量長度就能得知。不拉伸的彎折不會改變長度，所以也改變不了曲率。球面的曲率不是零，平面是零，兩者就不可能不變形地互換。

## 先看最直觀的解法

最簡單的做法是把經度當成 $x$、緯度當成 $y$，直接畫成方格。

問題出在經線。在地球上，經線越往北越靠近，最後在極點會合；在方格上，它們卻永遠平行。為了讓經線保持平行，高緯度的土地全都被**橫向拉長**了。在北緯 60 度，實際的緯線圈只有赤道的一半，畫在圖上卻一樣長，所以橫向被拉長 2 倍。

## 一步步想到麥卡托

1. **橫向已經被拉長了。** 緯度 $\varphi$ 的地方，橫向拉長 $1/\cos\varphi$ 倍。這是把經線畫成平行線的代價。
2. **形狀因此變扁。** 北緯 60 度的圓形湖泊，會變成寬是高兩倍的橢圓。
3. **那就讓直向也拉長一樣的倍數。** 湖泊又變回圓形，角度也正確了。這就是麥卡托投影。
4. **代價是面積。** 橫向 2 倍、直向 2 倍，面積就是 4 倍。
5. **換一個選擇。** 如果改成讓直向**縮短**同樣的倍數，面積就會正確，但形狀會更扁。這是等積投影的想法。

## 核心設計思想

> 橫向的拉長無法避免，能選擇的只有直向：跟著拉長可以保住形狀，反過來壓縮可以保住面積，兩者不可兼得。

## 圖像化：變形橢圓

在地球上畫許多一樣大的小圓，再看它們投影後變成什麼樣子。法國數學家 Tissot 在十九世紀用這個方法描述變形，所以稱為 Tissot 變形橢圓：

- **仍是圓形，但大小不一**：等角投影。
- **面積都一樣，但有的被壓扁**：等積投影。
- **大小與形狀都有一點改變**：折衷投影。

```map-figure
mercator | 麥卡托：圓形不變，越往兩極越大
gall-peters | 高爾-彼得斯：面積相同，形狀被拉長或壓扁
miller | Miller（本站使用）：都變一點，高緯度仍偏大
natural-earth | Natural Earth：經線彎曲，四角收圓
```

# 運作原理 {#how-it-works level=3}

## 三種圓柱投影，只差在直向

下面三種投影的橫座標都與經度成正比，差別只在緯度如何換成縱座標 $y$（地球半徑設為 1）：

| 投影 | 縱座標 | 直向倍率 |
| --- | --- | --- |
| 麥卡托 | $\ln\tan(\pi/4 + \varphi/2)$ | $1/\cos\varphi$ |
| 高爾-彼得斯 | $\sqrt{2}\,\sin\varphi$ | $\sqrt{2}\cos\varphi$ |
| Miller | $1.25\ln\tan(\pi/4 + 0.4\varphi)$ | $1/\cos(0.8\varphi)$ |

麥卡托與 Miller 的橫向倍率是 $1/\cos\varphi$。高爾-彼得斯把橫座標整體縮小 $\sqrt{2}$ 倍，所以是 $1/(\sqrt{2}\cos\varphi)$。

## 等角：麥卡托

Gerardus Mercator 在 1569 年發表，目的是幫助航海。因為角度正確，沿固定羅盤方向前進的航線（恆向線）在圖上是一條直線，用尺就能畫出來。

**適合**：導航、街道等小範圍的地圖。**不適合**：比較國家大小。

## 等積：高爾-彼得斯

James Gall 在 1855 年提出，Arno Peters 在 1973 年重新發表並大力推廣。任何兩塊土地的面積比例都正確，但只有南北緯 45 度的形狀不變形：赤道附近被拉得又高又窄，高緯度則被壓得又寬又扁。

**適合**：比較面積、畫人口或耕地的分布。**不適合**：辨認形狀。

## 折衷：羅賓森、Natural Earth、Miller

折衷投影放棄「完全正確」，讓每一種變形都不要太嚴重：

- **羅賓森**：Arthur H. Robinson 在 1963 年設計。經線是彎的，兩極畫成線段。美國國家地理學會在 1988 到 1998 年用它當世界地圖。
- **Natural Earth 投影**：Tom Patterson 設計，2008 年發表，外觀與羅賓森相近，四角更圓。
- **Miller**：O. M. Miller 在 1942 年提出。先把緯度乘以 0.8 再套用麥卡托，最後放大 1.25 倍，讓高緯度不會膨脹得那麼厲害。它的經線仍是直的，整張圖是長方形。

**適合**：掛在牆上看世界全貌。**不適合**：量測任何東西。

> **容易混淆**：Natural Earth 也是一套免費地圖資料的名稱。本站的海岸線與地形來自這套資料，但畫圖用的不是 Natural Earth 投影。

## 逐步範例：同一個圓變成什麼樣子

把地面上一個小圓放在不同緯度，看它在圖上的橫向倍率 × 直向倍率：

| 緯度 | 麥卡托 | 高爾-彼得斯 | Miller |
| ---: | --- | --- | --- |
| 0° | 1.00 × 1.00 | 0.71 × 1.41 | 1.00 × 1.00 |
| 45° | 1.41 × 1.41 | 1.00 × 1.00 | 1.41 × 1.24 |
| 60° | 2.00 × 2.00 | 1.41 × 0.71 | 2.00 × 1.49 |
| 72° | 3.24 × 3.24 | 2.29 × 0.44 | 3.24 × 1.87 |

麥卡托的兩個數字永遠相等，所以形狀不變。高爾-彼得斯的兩個數字相乘永遠是 1，所以面積不變。Miller 兩項都不成立，但兩項都比最壞的情況好一些。

## 該選哪一種？

```mermaid
flowchart TD
  A["要用地圖做什麼？"] -->|"量方向、看街道"| B["等角：麥卡托"]
  A -->|"比較面積、畫分布"| C["等積：高爾-彼得斯、Equal Earth"]
  A -->|"看世界全貌"| D["折衷：羅賓森、Natural Earth、Miller"]
```

# 深入分析 {#deep-dive level=4}

## 面積倍率怎麼算

在緯度 $\varphi$ 取一塊很小的長方形，東西向與南北向的長度分別是 $\cos\varphi\,d\lambda$ 與 $d\varphi$。對橫座標 $x = \lambda$ 的圓柱投影，它在圖上變成 $d\lambda$ 乘以 $y'(\varphi)\,d\varphi$。相除就是面積倍率：

$$
S(\varphi) = \frac{y'(\varphi)}{\cos\varphi}
$$

**麥卡托**：要求直向倍率 $y'$ 等於橫向倍率 $\sec\varphi = 1/\cos\varphi$，積分得到 $y = \ln\tan(\pi/4 + \varphi/2)$，因此

$$
S_{\text{Mercator}}(\varphi) = \sec^2\varphi
$$

代入 $\varphi = 60°$：$\cos 60° = 1/2$，所以倍率是 4。

**Miller**：令 $u = 0.8\varphi$，則 $y = 1.25\ln\tan(\pi/4 + u/2)$。對 $\varphi$ 微分，$1.25$ 與內層的 $0.8$ 正好相消，$y' = \sec(0.8\varphi)$，因此

$$
S_{\text{Miller}}(\varphi) = \sec\varphi\,\sec(0.8\varphi)
$$

| 緯度 | 麥卡托 | Miller（本站） |
| ---: | ---: | ---: |
| 0° | 1.00 | 1.00 |
| 30° | 1.33 | 1.26 |
| 45° | 2.00 | 1.75 |
| 60° | 4.00 | 2.99 |
| 72° | 10.47 | 6.04 |
| 80° | 33.16 | 13.14 |

麥卡托在極點的倍率是無限大，所以永遠畫不出南北極。

## 為什麼不能同時等角又等積？

設某一點的 Tissot 橢圓，兩個主軸的倍率是 $a$ 與 $b$。

1. 等角代表小圓仍是圓，所以 $a = b$。
2. 等積代表面積不變，所以 $ab = 1$。
3. 兩者都成立時，$a = b = 1$，每個方向的長度都不變。
4. 若整張地圖處處如此，它就是一個不改變長度的對應。依絕妙定理，曲率必須相同。
5. 但半徑 $R$ 的球面曲率是 $1/R^2$，平面是 $0$。矛盾。

所以不只是還沒有人找到，而是這種地圖**不可能存在**。

## 讀本站地圖時要注意什麼

世界歷史博物館與景觀地圖共用同一張底圖，使用 Miller 投影，顯示北緯 84 度到南緯 58 度，所以看不到南極洲。這個選擇的效果是：長方形的畫面容易平移與縮放、經線垂直，高緯度的膨脹也比麥卡托小。代價是面積與角度都不正確。

用本站的疆界資料實際計算，把每個政權在圖上的面積除以真實面積：

| 疆界（資料年份） | 真實面積（百萬平方公里） | 在本站地圖上放大 | 若改用麥卡托 |
| --- | ---: | ---: | ---: |
| [[russian-empire|俄羅斯帝國]]（1880 年） | 22.2 | 3.0 倍 | 4.2 倍 |
| [[mongol-empire|蒙古帝國]]（1280 年） | 27.4 | 1.8 倍 | 2.1 倍 |
| [[ottoman-empire|鄂圖曼帝國]]（1550 年） | 3.3 | 1.4 倍 | 1.5 倍 |
| [[mali-empire|馬利帝國]]（1350 年） | 1.0 | 1.1 倍 | 1.1 倍 |

真實面積是由資料集的簡化疆界算出，與文獻數字會有些差距。讀圖時記住四件事：

1. **不要用眼睛比較緯度不同的政權。** 1880 年的俄羅斯帝國實際上約是同年巴西帝國的 2.6 倍，在本站地圖上看起來卻有 7.6 倍。
2. **同一個緯度可以放心比較。** 圓柱投影的倍率只由緯度決定，東西方向的位置不影響。
3. **往北擴張會顯得更壯觀。** 疆界向北推進時，圖上增加的面積比實際多；向赤道推進則相反。
4. **直線不是最短的路。** 北緯 60 度上經度相差 180 度的兩點，沿緯線走約 10,008 公里，越過北極只要約 6,672 公里。博物館的路線在主要停靠點之間以直線連接，不代表實際航跡。

景觀地圖上也看得到同樣的效果。[[svalbard-seed-vault|斯瓦爾巴全球種子庫]]在北緯 78 度，周圍的島嶼被放大約 10.7 倍。

## 成立條件與 Edge Cases

| 情況 | 會發生什麼 |
| --- | --- |
| 緯度正好 90° | 麥卡托的 $y$ 趨近無限大；程式必須先限制緯度 |
| 跨越換日線 | 一塊土地可能被切成左右兩半，計算前要先切開 |
| 很小的範圍 | 緯度幾乎不變，各處倍率相同，相對大小仍可信 |
| 需要精密量測 | 正球體不夠準確，要改用橢球體公式 |

# 程式實作 {#implementation level=5}

## 面積倍率

先寫出公式版本，再用數值微分驗證。`numericScale` 只需要投影本身，不需要知道公式，所以能抓出推導錯誤。

```cpp
#include <cmath>
#include <functional>

const double PI = std::acos(-1.0);
double rad(double deg) { return deg * PI / 180; }

// 投影：緯度（度）→ 縱座標，地球半徑為 1
double mercatorY(double lat) { return std::log(std::tan(PI / 4 + rad(lat) / 2)); }
double millerY(double lat) { return 1.25 * std::log(std::tan(PI / 4 + 0.4 * rad(lat))); }

// 面積倍率的公式；赤道為 1
double mercatorScale(double lat) { return 1 / std::pow(std::cos(rad(lat)), 2); }
double millerScale(double lat) { return 1 / (std::cos(rad(lat)) * std::cos(0.8 * rad(lat))); }

// 驗證：量出直向倍率，再乘上橫向倍率
double numericScale(const std::function<double(double)>& y, double lat) {
    const double h = 1e-4;                                       // 度
    double vertical = (y(lat + h) - y(lat - h)) / rad(2 * h);    // 中央差分
    return vertical / std::cos(rad(lat));
}
```

```python
from math import cos, log, pi, radians, tan


# 投影：緯度（度）→ 縱座標，地球半徑為 1
def mercator_y(lat):
    return log(tan(pi / 4 + radians(lat) / 2))


def miller_y(lat):
    return 1.25 * log(tan(pi / 4 + 0.4 * radians(lat)))


# 面積倍率的公式；赤道為 1
def mercator_scale(lat):
    return 1 / cos(radians(lat)) ** 2


def miller_scale(lat):
    return 1 / (cos(radians(lat)) * cos(0.8 * radians(lat)))


# 驗證：量出直向倍率，再乘上橫向倍率
def numeric_scale(y, lat, h=1e-4):
    vertical = (y(lat + h) - y(lat - h)) / radians(2 * h)   # 中央差分
    return vertical / cos(radians(lat))


for lat in (0, 45, 60, 72, 80):
    print(lat, round(mercator_scale(lat), 2), round(miller_scale(lat), 2))
```

```javascript
const rad = (deg) => (deg * Math.PI) / 180

// 投影：緯度（度）→ 縱座標，地球半徑為 1
const mercatorY = (lat) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2))
const millerY = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * rad(lat)))

// 面積倍率的公式；赤道為 1
const mercatorScale = (lat) => 1 / Math.cos(rad(lat)) ** 2
const millerScale = (lat) => 1 / (Math.cos(rad(lat)) * Math.cos(0.8 * rad(lat)))

// 驗證：量出直向倍率，再乘上橫向倍率
function numericScale(y, lat, h = 1e-4) {
  const vertical = (y(lat + h) - y(lat - h)) / rad(2 * h)   // 中央差分
  return vertical / Math.cos(rad(lat))
}
```

Python 版本會印出：

```text
0 1.0 1.0
45 2.0 1.75
60 4.0 2.99
72 10.47 6.04
80 33.16 13.14
```

## 輸入與輸出

| 呼叫 | 結果（約） |
| --- | ---: |
| `mercatorScale(60)` | 4.00 |
| `numericScale(mercatorY, 60)` | 4.00 |
| `millerScale(60)` | 2.99 |
| `numericScale(millerY, 60)` | 2.99 |
| `mercatorScale(78.24)` | 24.07 |
| `millerScale(78.24)` | 10.66 |

最後兩列是斯瓦爾巴種子庫的緯度。南緯與北緯的結果相同，因為餘弦函數左右對稱。

## 常見錯誤

1. **忘記把角度換成弧度。** 三角函數吃的是弧度；直接傳入 60 不會報錯，只會得到荒謬的數字。
2. **只算一個方向。** $1/\cos\varphi$ 是長度的倍率。面積要乘上兩個方向，麥卡托要再平方一次。
3. **把單點倍率當成整個國家的倍率。** 倍率隨緯度改變，大國要沿著疆界積分，不能只代入中心點。
4. **沒有限制緯度。** 接近 90 度時結果會爆增或變成無限大。
5. **用投影後的座標算距離。** 距離要在球面上計算，不能量圖上的直線。

# 延伸學習 {#beyond level=6}

## 實務應用

- **網路地圖**：多數線上街道地圖使用麥卡托的變體 Web Mercator。放大到街道時，角度正確、北方永遠朝上，比面積正確更重要。它通常在南北緯約 85.05 度截斷，因為這樣整張世界地圖正好是正方形，方便切成圖磚。
- **統計地圖**：用顏色表示人口密度或耕地時應該用等積投影，否則高緯度的顏色會占去太多畫面。
- **歷史地圖**：先看緯度，再談大小。

## 常見迷思

**「彼得斯投影才是正確的地圖。」** 它的面積比例正確，形狀卻明顯變形。它指出了麥卡托不適合當世界掛圖，這是對的；但它也是一種取捨，不是沒有變形的地圖。

**「麥卡托是為了讓歐洲看起來更大。」** 它的設計目的是航海，高緯度膨脹是保住角度的必然結果，南半球的高緯度也一樣膨脹。至於長期把它當成教室掛圖是否造成偏見，是另一個值得討論的問題。

**「換成地球儀就沒有問題。」** 地球儀確實沒有投影變形，但一次只看得到半邊，也不方便量測與攜帶。

## 相似投影比較

| 投影 | 等角 | 等積 | 經線 | 適合情境 |
| --- | :-: | :-: | --- | --- |
| 麥卡托 | 是 | 否 | 直線 | 導航、街道 |
| 高爾-彼得斯 | 否 | 是 | 直線 | 比較面積 |
| Equal Earth | 否 | 是 | 曲線 | 需要等積、又希望外觀自然 |
| 羅賓森、Natural Earth | 否 | 否 | 曲線 | 世界掛圖 |
| Miller | 否 | 否 | 直線 | 長方形的世界地圖 |

## 在本站繼續探索

帶著「緯度越高越誇張」這個想法，到其他館走一趟：

1. 在世界歷史博物館比較[[russian-empire|俄羅斯帝國]]與[[mali-empire|馬利帝國]]，先用眼睛估計，再對照前面的表格。
2. 看[[magellan-route|麥哲倫的環球航線]]與[[manila-galleon-route|馬尼拉大帆船航線]]如何在地圖邊緣斷開。它們沒有中斷，只是地圖必須從某條經線剪開。
3. 在景觀地圖從赤道附近的[[galapagos-islands|加拉巴哥群島]]移到[[svalbard-seed-vault|斯瓦爾巴全球種子庫]]，感受比例尺的改變。

## 接下來可以讀什麼？

續篇是[[great-circle|地球上最短的路]]：直線既然會騙人，真正最短的航線該怎麼算？

想知道航海時代的人為什麼需要這種地圖，可以讀[[age-of-discovery|大航海時代]]。想深入數學，參考資料中 Snyder 的手冊列出了各種投影的完整公式。
