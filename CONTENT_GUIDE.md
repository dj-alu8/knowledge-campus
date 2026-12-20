# 內容撰寫指南

每本書是一個資料夾：

```text
content/books/<id>/
  book.md        必要（或 book.json）
  assets/        選用圖片，內文以 assets/檔名 引用
```

從 `content/schema/book-template.md` 複製開始。`npm run validate` 會指出錯誤；完整欄位定義在 `content/schema/book.schema.json`。

## 誠信規則

- 禁止捏造論文、作者、年份、網址或演算法性質。
- 參考資料只有在實際查證過書目後才能設 `verified: true`，否則一律 `false`，網站會標示「待確認」。
- 內文無法確認的敘述，直接寫「待確認」。
- 複雜度要寫出成立前提（`complexityAssumptions`），例如使用哪種 Priority Queue。
- 書中的程式碼必須真的執行過。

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
| `visualization` | 選用，`{ pluginId, chapterId }` |
| `status` | `published` 才會上架 |

演算法館藏的書架：`algorithm/fundamentals`（基礎概念）、`algorithm/searching`（搜尋）、`algorithm/sorting`（排序）、`algorithm/divide-and-conquer`（分治法）、`algorithm/two-pointers`（雙指標）、`algorithm/sliding-window`（滑動視窗）、`algorithm/greedy`（貪心法）、`algorithm/dynamic-programming`（動態規劃）、`algorithm/graph-theory`（圖論）、`algorithm/shortest-path`（最短路徑）、`algorithm/minimum-spanning-tree`（最小生成樹）、`algorithm/string-matching`（字串匹配）、`algorithm/backtracking`（回溯法）、`algorithm/computational-geometry`（計算幾何）、`algorithm/numerical-algorithms`（數值演算法）、`algorithm/advanced-algorithms`（進階演算法）。

### 關聯

`prerequisite`（先備，不可循環）、`related`、`alternative`、`variant`、`improvement`、`application`、`derived-from`、`used-by`。

已收錄的知識用 `targetId`，尚未收錄的用 `label` 佔位。關聯可以跨館藏。

### 封面

不指定也會自動產生。想更貼近主題可設 `cover.motif`：`sorting/bars`、`sorting/bubble`、`sorting/selection`、`sorting/insertion`、`sorting/merge`、`sorting/quick`、`sorting/heap`、`searching/linear`、`searching/bisect`、`graph/network`、`graph/bfs`、`graph/dfs`、`shortest-path/dijkstra`、`shortest-path/relax`、`shortest-path/matrix`、`mst/forest`、`mst/grow`、`dp/matrix`、`dp/fibonacci`、`dp/subarray`、`recursion`、`string/match`、`math/growth`、`concept`、`structure`、`paper`、`gears`。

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

## Markdown 語法

- 表格、清單等 GFM 語法；行內公式 `$O(n)$`，獨立公式 `$$…$$`。
- 相鄰的 `cpp`、`python`、`javascript` 程式碼區塊會合併成分頁。
- 內部連結：`[[dijkstra]]` 或 `[[dijkstra|顯示文字]]`，不存在的目標會被檢查出來。
- 流程圖：`mermaid` 區塊。
- 陣列圖：`diagram-array` 區塊，`*x*` 目前、`~x~` 排除、`+x+` 完成，行尾 ` | 說明`：

```diagram-array
1 3 *5* 7 9 | 檢查中間元素
~1~ ~3~ ~5~ *7* 9 | 左半排除
```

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
