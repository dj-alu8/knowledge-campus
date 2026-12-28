# 內容撰寫指南

每本書是一個資料夾：

```text
content/books/<id>/
  book.md        必要（或 book.json）
  assets/        選用圖片，內文以 assets/檔名 引用
```

在網站上寫的書可以用「內容工作室 → 備份與匯出 → 匯出為 Repo 格式」打包成這個結構，在專案根目錄解壓即可。

從 `content/schema/book-template.md` 複製開始。`npm run validate` 會指出錯誤；完整欄位定義在 `content/schema/book.schema.json`。

## 誠信規則

- 禁止捏造論文、作者、年份、網址或演算法性質。
- 參考資料只有在實際查證過書目後才能設 `verified: true`，否則一律 `false`，網站會標示「待確認」。
- 內文無法確認的敘述，直接寫「待確認」。
- 複雜度要寫出成立前提（`complexityAssumptions`），例如使用哪種 Priority Queue。
- 書中的程式碼必須真的執行過。
- 自然科學類的重要說法要標示證據程度；健康內容只寫一般衛教，並寫明何時該看獸醫。

## Front matter

| 欄位 | 說明 |
| --- | --- |
| `id` | 永久識別碼，小寫英數與連字號，等於資料夾名稱，**建立後不可更改** |
| `slug` | 網址名稱，可更改 |
| `title`、`englishTitle` | 中文與英文名稱 |
| `type` | 知識類型，`algorithm` 會檢查六層章節與複雜度是否齊全 |
| `collectionIds`、`categoryIds` | 館藏與書架，可多個 |
| `coreIdea` | 一句話核心理念，會出現在書籍預覽 |
| `summary` | 兩三句簡介 |
| `metadata` | 複雜度、輸入輸出、限制、設計典範、應用 |
| `relationships` | 與其他知識的關聯 |
| `references` | 參考資料 |
| `evidence` | 自然科學類使用，見「自然科學類書籍」 |
| `lastReviewed` | 最後查核日期，`YYYY-MM-DD` |
| `visualization` | 選用，`{ pluginId, chapterId }` |
| `status` | `published` 才會上架 |

演算法館藏的書架：`algorithm/fundamentals`（基礎概念）、`algorithm/searching`（搜尋）、`algorithm/sorting`（排序）、`algorithm/divide-and-conquer`（分治法）、`algorithm/two-pointers`（雙指標）、`algorithm/sliding-window`（滑動視窗）、`algorithm/greedy`（貪心法）、`algorithm/dynamic-programming`（動態規劃）、`algorithm/graph-theory`（圖論）、`algorithm/shortest-path`（最短路徑）、`algorithm/minimum-spanning-tree`（最小生成樹）、`algorithm/string-matching`（字串匹配）、`algorithm/backtracking`（回溯法）、`algorithm/computational-geometry`（計算幾何）、`algorithm/numerical-algorithms`（數值演算法）、`algorithm/advanced-algorithms`（進階演算法）。

貓咪館藏的書架：`cat/genetics`（遺傳學）、`cat/coat-colors`（毛色與花紋）、`cat/breeds`（貓咪品種）、`cat/behavior`（行為心理學）、`cat/communication`（貓咪語言）、`cat/anatomy`（解剖與生理構造）、`cat/senses`（感官系統）、`cat/nutrition`（營養與飲食）、`cat/health`（健康與疾病）、`cat/care`（飼養與環境）、`cat/evolution`（演化與歷史）、`cat/fun-facts`（科學冷知識）。

### 關聯

`prerequisite`（先備，不可循環）、`related`、`alternative`、`variant`、`improvement`、`application`、`derived-from`、`used-by`。

已收錄的知識用 `targetId`，尚未收錄的用 `label` 佔位。關聯可以跨館藏。

### 封面

不指定也會自動產生。想更貼近主題可設 `cover.motif`：`sorting/bars`、`sorting/bubble`、`sorting/selection`、`sorting/insertion`、`sorting/merge`、`sorting/quick`、`sorting/heap`、`searching/linear`、`searching/bisect`、`graph/network`、`graph/bfs`、`graph/dfs`、`shortest-path/dijkstra`、`shortest-path/relax`、`shortest-path/matrix`、`mst/forest`、`mst/grow`、`dp/matrix`、`dp/fibonacci`、`dp/subarray`、`recursion`、`string/match`、`math/growth`、`concept`、`structure`、`paper`、`gears`。貓咪與生物圖樣（`cat/…`、`bio/…`）列在 `src/covers/cat-motifs.ts`。

`cover.palette`：`moss`、`cream`、`dusk`、`terracotta`、`sky`、`plum`、`mustard`、`sage`、`night`、`rose`。

## 章節

章節以一級標題切分，例如 `# 快速理解 {#quick-insight level=1}`。六層模板可增刪、可只寫一部分：

| 層次 | id | 要回答的問題 |
| --- | --- | --- |
| 1 | `quick-insight` | 這是什麼、解決什麼問題、簡單範例、複雜度摘要 |
| 2 | `intuition` | 生活比喻、直觀解法哪裡不夠、如何一步步想到它 |
| 3 | `how-it-works` | 步驟、逐步範例、虛擬碼、互動示範 |
| 4 | `deep-dive` | 正確性證明、複雜度推導、Edge Cases、優缺點 |
| 5 | `implementation` | C++／Python／JavaScript、輸入輸出、常見錯誤 |
| 6 | `beyond` | 應用、適用時機、相似演算法比較、延伸閱讀 |

寫作時讓第一層在一分鐘內讀完；先說為什麼，再說怎麼做；證明要說出不變量，不要只說「顯然」。

## 自然科學類書籍

`scientific-concept`、`biological-mechanism`、`genetics`、`species`、`breed`、`behavior`、`anatomy`、`physiology`、`nutrition`、`health-condition`、`care-guide`、`scientific-research` 使用五層結構，可參考 `content/books/cat-tongue/`：

| 層次 | id | 要回答的問題 |
| --- | --- | --- |
| 1 | `thirty-seconds` | 一句話核心、最值得記住的重點 |
| 2 | `everyday` | 生活中看得到什麼、為什麼會這樣 |
| 3 | `science` | 定義、機制、圖解 |
| 4 | `research` | 研究發現、限制、未解問題 |
| 5 | `further-reading` | 常見迷思、延伸問題 |

```yaml
evidence:
  - level: established   # 已有充分證據
    claim: ...
  - level: supported     # 研究支持，但仍有限制（note 寫出限制）
    claim: ...
    note: ...
  - level: hypothesis    # 尚未確認的假說
    claim: ...
  - level: myth          # 常見迷思：claim 寫迷思，note 寫正確內容
    claim: ...
    note: ...
lastReviewed: 2026-12-20
```

- `book.en.md` 的 `evidence` 依相同順序只寫 `claim` 與 `note`，證據程度沿用 `book.md`。
- `health-condition`、`nutrition`、`care-guide` 必須有 `metadata.seekVetWhen`。
- `established` 與 `myth` 會自動成為學院的冷知識，每一則都要能單獨讀懂。
- 研究之間有分歧時照實呈現分歧，不要只挑一種畫成定論。

## 歷史資料

內建歷史資料不寫成 `book.md`，而是 `content/history/*.yaml` 的一筆一筆資料，建置時各自產生中英文兩版的書。檔名決定類型：`events`、`people`、`polities`（可用 `t: dynasty` 或 `t: civilization`）、`periods`、`places`、`routes`。`regions.yaml` 是地區登記、`tours.yaml` 是歷史播放，兩者是地圖設定，不是書。

```yaml
- id: battle-of-salamis          # 永久且唯一
  zh: 薩拉米斯海戰
  en: Battle of Salamis
  wiki: Battle of Salamis        # 英文維基百科條目名稱，用來核對年代與座標
  d: [480 BCE]                   # 開始；長時期再加結束，如 [1467, 1477]
  p: year                        # 精度：day month year decade century millennium
  in: [greece, middle-east]      # regions.yaml 的地區，第一個是核心地區
  at: [23.57, 37.95]             # [經度, 緯度]
  pl: 薩拉米斯海峽
  PL: Straits of Salamis
  k: battle                      # 事件類型
  i: 1                           # 1 在世界地圖就顯示，3 放大後才顯示
  c: high                        # 可信度：high medium low
  s: 一到兩句摘要。              # 小寫為中文，對應的大寫為英文，必須成對
  S: One or two sentences.
  rel: { contributes-to: [classical-greece] }
```

| 欄位 | 意義 |
| --- | --- |
| `b` `h` `r` | 歷史背景、詳細歷程、影響；較長的內容寫在 `details.yaml`（也可以寫 `v`），以 `id` 併入 |
| `src` | 寫在 `details.yaml`，列出引用的文獻，對應 `sources.yaml` 的 `id` |
| `stages.yaml` | 地點各時期的沿革，以 `id` 併入；`[開始, 結束或 null, 中文, 英文]`，依時間排序且不重疊，沒有把握的期間留白 |
| `v` `dis` `u` | 不同觀點、爭議、年代的不確定之處 |
| `pol` `civ` `who` | 相關政權、文明、人物 |
| `geo` | 疆界資料集（Cliopatria）中的名稱，必須存在於 `public/history/boundaries/index.json` |
| `path` `br` `rk` | 路線的主線、支線與類型（`trade` `culture` `exploration` `migration` `campaign`）。`path` 等同 GeoJSON 的 LineString，加上 `br` 等同 MultiLineString。跨越換日線時直接寫下一個點的經度，例如 `[170, 10], [-170, 12]` |
| `rel` | 關聯。需要說明時寫成 `{ to, n, N, p, P, src }`：說明、觀點與來源 |

- **年代**：寫 `221 BCE` 或 `1945-08-15`。沒有西元 0 年。不確定時降低 `p` 並用 `u` 說明，不要假裝精確。
- **文獻**：加深內容時先讀史料與研究，不要只改寫百科。文獻登記在 `sources.yaml`，只登記實際打開讀過的；只讀過摘要時寫 `read: abstract`，介面會標示。內文要寫明說法出自誰（例如「《史記》記載」），並在 `v` 說明史料的立場、成書時間與學者的不同看法。同時代的證據與後世的說法要分開。引文保持簡短，以自己的話改寫。
- **因果**：只有通行研究明確支持時才用 `causes`、`contributes-to`。時間先後不等於因果。
- **疆界**：不得用現代國界代替，也不得自行推估形狀。沒有資料就不寫 `geo`。
- **座標**：條約與會議取簽署的建築，找不到確切位置時取城市，並在 `pl` 寫明。路線只連接主要停靠點，不要假裝是實際航跡；海路要繞過陸地。
- **核對**：新增後執行 `node scripts/history/verify.mjs`（需要網路，只送出條目名稱），結果寫入 `verified.json`。比對不上的條目會顯示「待確認」；確認自己沒寫錯後保持原狀即可，不要為了通過而改年代。

在網站上新增：工作室 → 新增書籍 → 選擇歷史類型，或在博物館的地區面板按「在這個位置新增事件」。GeoJSON 匯入時，每個 Feature 的 `properties` 需要 `name`（或 `title`）與 `startDate`（或 `validFrom`），多邊形成為歷史疆界、線成為路線（MultiLineString 的第一段是主線，其餘是支線）、點成為地點（有 `kind` 時為事件）。

## 交通資料

內建交通資料是 `content/traffic/` 的 YAML，建置時產生中英文兩版的書。每個檔案開頭的註解說明欄位順序。

| 檔案 | 內容 |
| --- | --- |
| `countries.yaml` | 官方來源（`sources`）與國家檔案；速限沒有來源鍵就會標示待查證 |
| `rail-maritime.yaml` | 每國的軌距、傳統鐵路行駛方向與 IALA 浮標分區，合併到國家檔案；每一項各自附來源，沒有來源鍵就會標示待查證 |
| `semantics.yaml` | 各國共用的標誌意義（semanticId）、應採取的行動與容易混淆的標誌 |
| `signs/*.yaml` | 各國標誌：`[官方編號, Commons 檔名, semanticId, 官方名稱, {覆寫}]` |
| `signals.yaml`、`markings.yaml`、`rules.yaml`、`regulations.yaml`、`quiz.yaml` | 號誌、標線、特殊規則、法規版本、情境題 |
| `signs-checked.json`、`world.json`、`images.json` | 由 `scripts/traffic/` 產生，不要手動修改 |

- 意義相同才能共用 semanticId；只是外形相似時寫在「容易混淆」。
- 官方名稱用原文，不翻譯；編號有小數或前導零時要加引號。
- 不知道的欄位留空，不要填推測值。各州或省不同時寫明適用區域。
- 號誌秒數只供示範，介面會標示；不要寫成真實秒數。
- 新增標誌後依序執行 `node scripts/traffic/check-signs.mjs`、`node scripts/traffic/verify.mjs`、`node scripts/traffic/download.mjs`，最後 `npm run validate`。

也可以在網站的內容工作室新增同樣七種類型，或以 JSON 批次匯入。

## 景觀景點

內建景觀是 `content/landmarks/*.yaml`，建置時產生中英文兩版的書。中文用小寫欄位，對應的英文用大寫。

| 欄位 | 內容 |
| --- | --- |
| `id`、`zh`、`en`、`wiki` | Knowledge ID、中英文名稱、英文維基百科條目名稱 |
| `k`、`also`、`cont` | 類型、另外要放上的類型書架、洲；可用的值在 `src/core/landmark.ts` |
| `cc`、`c`／`C` | 底圖的國家代碼、顯示的國名 |
| `d`／`D` | 形成或建造的時間，一句話；超級工程與科學設施寫動工與啟用年份 |
| `sp` | 核心規格，每項為 `[中文名稱, 英文名稱, 中文數值, 英文數值]`，最多 8 項；`mega-engineering` 與 `science-facility` 必填。這兩類的 `l`／`L` 寫成一句話，會當作「看點」顯示在地圖面板 |
| `s`／`S`、`o`／`O`、`l`／`L`、`n`／`N` | 30 秒認識、成因或歷史、值得看什麼、補充與爭議（選填） |
| `i` | 重要程度 1 到 3；1 最優先顯示在地圖上 |
| `un`、`at` | 世界遺產登記在別的條目時填條目名稱或 QID，不在名錄內填 `none`；Wikidata 沒有座標時才填 `at` |
| `rel` | 與其他書的關聯 |

- 新增或修改後執行 `node scripts/landmarks/verify.mjs`：座標取自 Wikidata，世界遺產編號與 UNESCO 官方名錄對照，英文版的每個數字都要能在英文維基百科條目找到。結果寫入 `verified.json`，不要手動修改。
- 數字只出現在另一個條目時，登記在 `scripts/landmarks/elsewhere.json`；兩處都找不到就刪掉或改寫，不要保留。規格的數字也可以只出現在條目的資訊框；中文可以換算單位，英文用條目原有的單位。
- 現有景點換類型時保留 `id`，原本的類型放進 `also`，不要另建一筆。
- 核對的是數字，不是每一句話。成因或年代有不同說法時寫進「補充與爭議」。
- 門票、開放時間、交通方式會很快過時，不收錄。

照片取自 Wikimedia Commons，每個景點最多一張：

1. 在 Commons 找照片，親眼確認拍的是該景點，授權是公有領域、CC0、CC BY 或 CC BY-SA。近代建築還要留意當地是否允許自由使用建築照片。
2. 在 `scripts/landmarks/photo-picks.json` 填檔名；照片只拍到其中一部分時用 `zh`／`en` 說明。沒有合適的填 `null`，不要用其他地方代替。
3. 執行 `node scripts/landmarks/photos.mjs`：下載、縮小成 WebP 放到 `public/landmarks/photos/`，並把作者、授權與出處寫入 `content/landmarks/photos.json`，不要手動修改。

## Linux 核心原始碼

`linux-*` 書籍全部以同一個版本為準（目前是 **v7.4**，x86-64），不混用版本。唯一的例外是 `linux-cfs`：CFS 在 6.6 被取代，所以固定在 v6.5，並在書中註明。

- 第一次提到的函式或結構連到 Elixir 的定義行：``[`pick_eevdf`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L1132)``。連結文字必須出現在那一行。
- 摘錄用 `c` 程式碼區塊，第一行固定為 `/* 檔案:行號 · Linux v7.4 · GPL-2.0 */`，內容逐字取自原始碼；省略處寫 `/* … */`，不可改寫或自行補註解。
- 書中可執行的 Python 與 JavaScript 是簡化模型，要說明省略了什麼；JavaScript 範例加進 `tests/unit/linux-books.test.ts`。
- 沒有執行過的指令不要附上看似真實的輸出。

查證：從 kernel.org 下載並解壓縮原始碼（放在專案外），執行 `node scripts/linux/verify-source.mjs <v7.4 資料夾> <v6.5 資料夾>`。

升級版本時，把連結與摘錄標頭的版本一起換掉，加上 `--fix` 調整連結行號，再逐一處理列出的摘錄；機制若已改變要改寫內文。最後更新 `linux-books.test.ts` 的版本。

## Markdown 語法

- 表格、清單等 GFM 語法；行內公式 `$O(n)$`，獨立公式 `$$…$$`。表格內的公式不要用 `|`（會被當成欄位分隔），絕對值寫成 `\lvert x \rvert`。
- 相鄰的 `cpp`、`python`、`javascript` 程式碼區塊會合併成分頁。
- 內部連結：`[[dijkstra]]` 或 `[[dijkstra|顯示文字]]`，不存在的目標會被檢查出來；表格內也可以使用。
- 流程圖：`mermaid` 區塊。
- 陣列圖：`diagram-array` 區塊，`*x*` 目前、`~x~` 排除、`+x+` 完成，行尾 ` | 說明`：

```diagram-array
1 3 *5* 7 9 | 檢查中間元素
~1~ ~3~ ~5~ *7* 9 | 左半排除
```

- 貓咪插圖：`cat-figure` 區塊，每行一隻貓，最多 8 隻：`外觀 [選項] | 說明`。外觀名稱見 `src/cats/look.ts` 的 `FIGURE_LOOKS`（orange、black、grey、cream、white、tabby、blotched、mackerel、spotted、ticked、grey-tabby、chocolate-tabby、calico、tortoiseshell、dilute-tortoiseshell、colorpoint、blue-point、black-white-high、grey-white、grey-white-blotched、long-tabby、lilac、fawn 等）；選項有 `blink`（眨眼）、`wag`（搖尾）、`knead`（踩踩）、`tail=up|hook|puffed|low|wrap`、`long`（長毛）。插圖下方會自動註明「示意插圖」，不要用它代替真實照片當證據：

```cat-figure
mackerel | 鯖魚紋：細直條紋
spotted | 斑點：條紋斷成點
tabby tail=up wag | 尾巴豎直
```

- 地圖插圖：`map-figure` 區塊，每行一張，最多 4 張，以真實海岸線繪製。`driving | 說明` 以交通圖鑑的資料標出靠左與靠右的國家；`path 經度,緯度 經度,緯度 | 說明` 比較大圓航線與固定方向的航線（兩點經度差須小於 180 度）。`投影 | 說明` 畫出世界地圖與變形橢圓，投影有 `mercator`、`gall-peters`、`miller`、`natural-earth`；`size mercator 國家代碼… | 說明` 與 `size true 國家代碼… | 說明` 以相同比例尺比較國家（最多 3 國，代碼見 `public/history/base.json`）：

```map-figure
size mercator GRL COD | 麥卡托地圖上的大小
size true GRL COD | 實際大小
```

- 折線圖：`line-chart` 區塊，1 到 3 條線，最多 60 個點，會附上圖例、游標讀數與表格。`x log`、`y log` 表示該軸用對數；數字必須是算出來或有來源的，示意圖要在 `note` 說明：

```line-chart
x: 天數 | 0 10 20 30
y: 感染中的人口比例（%）
R0 = 2: 0.01 0.03 0.07 0.2
note: 模擬結果
```

- 逐步動畫：不寫在內文，而是在 front matter 加 `visualization: { pluginId: <id>, chapterId: how-it-works }`，英文版共用同一個設定。

不支援原始 HTML。

## 英文版

`content/books/<id>/book.en.md` 是同一本書的英文文字，格式與 `book.md` 相同，但 front matter 只能有這些欄位：

```yaml
id: kruskal            # 必須與 book.md 相同
title: Kruskal         # 選填，預設使用 englishTitle
summary: ...
coreIdea: ...
tags: [graph theory]
metadata:              # 只寫含有文字、需要翻譯的欄位；複雜度沿用 book.md
  input: ...
relationships:         # key 是 targetId；尚未收錄的主題用 book.md 中的 label
  prim: { note: ... }
  某個中文 label: { label: English name }
```

- 章節的 id、層次與順序必須與 `book.md` 完全相同，程式碼與圖表區塊也要對應；英文版的 JavaScript 範例同樣會被測試執行。
- 參考資料、難度、分類、日期與關聯目標只寫在 `book.md`，兩種語言共用。
- 修改 `book.md` 的內容時要同步修改 `book.en.md`。工具只檢查結構與殘留中文，不會發現兩邊意思不同。
- 沒有英文版也能上架：英文介面會顯示中文內容並註明。`npm run validate` 會提出警告，單元測試則要求內建書籍都有英文版。
- 館藏的英文說明放在 `content/collections/<id>.en.json`（`description`、`domain`、`shelves`）；名稱使用 `englishName`。

## 完成檢查

1. `npm run validate` 沒有錯誤與警告。
2. `npm run dev` 開啟該書，確認公式、表格與程式碼分頁。
3. 從相關書籍補上回連。
