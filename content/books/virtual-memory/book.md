---
id: virtual-memory
slug: virtual-memory
title: "虛擬記憶體與分頁"
englishTitle: "Virtual Memory and Paging"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/memory]
tags: ["分頁","位址轉換","TLB","缺頁"]
difficulty: intermediate
summary: "分頁把記憶體切成固定大小的塊，靠頁表對應。它讓行程彼此隔離、共用同一份程式，並能使用超過實體容量的位址空間。"
coreIdea: "程式看到的位址不是真正的位址；每次存取都由硬體查表，換成實體記憶體的位置。"
cover: { motif: structure, palette: sky }
metadata:
  constraints: ["每次存取都多一道轉換，必須靠 TLB 加速","實體記憶體嚴重不足時會不斷換頁而幾乎停擺"]
  applications: ["行程隔離","記憶體對應檔案","共用函式庫","寫入時複製"]
  implementations: [python, javascript]
relationships:
  - { type: used-by, targetId: page-replacement, note: "記憶體滿了要決定換出哪一頁" }
  - { type: related, targetId: process-and-thread, note: "每個行程有自己的頁表" }
  - { type: related, targetId: hash-table, note: "同樣以查表換取快速對應" }
  - { type: related, targetId: memory-allocation, note: "在虛擬位址空間裡再切成小塊" }
  - { type: used-by, targetId: linux-page-fault, note: "Linux 如何處理一次缺頁" }
  - { type: used-by, targetId: linux-page-allocator, note: "Linux 如何找出連續的實體頁框，大頁特別需要它" }
  - { type: related, targetId: cpu-cache, note: "TLB 是位址轉換專用的快取" }
references:
  - { title: "Virtual Memory", authors: "Peter J. Denning", year: 1970, source: "ACM Computing Surveys 2(3), 153–189", url: "https://doi.org/10.1145/356571.356573", verified: true }
  - { title: "One-Level Storage System", authors: "T. Kilburn, D. B. G. Edwards, M. J. Lanigan, F. H. Sumner", year: 1962, source: "IRE Transactions on Electronic Computers EC-11(2), 223–235", url: "https://doi.org/10.1109/TEC.1962.5219356", verified: true }
  - { title: "Operating Systems: Three Easy Pieces", authors: "Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau", year: 2018, source: "Arpaci-Dusseau Books", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", verified: true }
  - { title: "Efficient virtual memory for big memory servers", authors: "Arkaprava Basu, Jayneel Gandhi, Jichuan Chang, Mark D. Hill, Michael M. Swift", year: 2013, source: "ISCA '13, 237–248", url: "https://doi.org/10.1145/2485922.2485943", verified: true }
  - { title: "Practical, transparent operating system support for superpages", authors: "Juan Navarro, Sitaram Iyer, Peter Druschel, Alan Cox", year: 2002, source: "ACM SIGOPS Operating Systems Review 36(SI), 89–104", url: "https://doi.org/10.1145/844128.844138", verified: true }
  - { title: "Transparent Hugepage Support", source: "The Linux Kernel documentation", url: "https://docs.kernel.org/admin-guide/mm/transhuge.html", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-28
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

每個行程都以為自己獨占一整片連續的記憶體，這片叫做**虛擬位址空間**。實際上，它被切成固定大小的**頁**（常見為 4 KB），每一頁對應到實體記憶體中的某個**頁框**，順序可以完全打亂。

```mermaid
flowchart LR
  subgraph V["虛擬位址空間"]
    V0["頁 0"]
    V1["頁 1"]
    V2["頁 2"]
  end
  subgraph P["實體記憶體"]
    P1["頁框 1"]
    P3["頁框 3"]
    P5["頁框 5"]
  end
  D[("磁碟")]
  V0 --> P3
  V1 -.->|不在記憶體| D
  V2 --> P5
```

負責對應的表稱為**頁表**，查表由處理器裡的記憶體管理單元（MMU）自動完成。

## 帶來什麼好處？

- **隔離**：兩個行程的頁表不同，誰也看不到對方的記憶體。
- **不必連續**：實體記憶體零碎也沒關係。
- **比實際更大**：不常用的頁可以先放在磁碟。
- **共用**：多個行程的頁表可以指向同一個頁框，例如共用函式庫。

# 建立直覺 {#intuition level=2}

## 生活化比喻

圖書館的讀者拿到的是「第 5 冊第 20 頁」，不是「二樓靠窗書架第三層」。管理員查目錄後才知道那一冊現在放在哪裡。書可以搬到別的架上，只要更新目錄，讀者的說法完全不用改。

如果目錄寫著「目前在倉庫」，管理員會請你稍等，把書取回來放到架上，再更新目錄。這就是**缺頁**。

## 為什麼要切成固定大小？

若每個程式要一整塊連續空間，釋放之後會留下大小不一的空洞，明明總量足夠，卻放不下新的程式。大小一致時，任何空框都能放任何一頁。

代價是最後一頁常常用不滿，平均大約浪費半頁，稱為**內部碎片**。

# 運作原理 {#how-it-works level=3}

## 位址轉換

頁大小 $4096 = 2^{12}$ 時，位址的低 12 位元是**頁內偏移**，其餘是**虛擬頁號**。

以位址 `0x2ABC` 為例：

1. 頁號 = `0x2`，偏移 = `0xABC`。
2. 查頁表：第 2 頁 → 第 5 框。
3. 實體位址 = `0x5` 接上 `0xABC` = `0x5ABC`。

偏移不變，只換掉前面的號碼。

## 頁表項目裡有什麼？

| 欄位 | 用途 |
| --- | --- |
| 頁框號 | 實體位置 |
| 有效位元 | 這一頁現在在不在記憶體 |
| 權限 | 可讀、可寫、可執行 |
| 存取位元 | 最近是否用過，供[[page-replacement|頁面置換]]參考 |
| 修改位元 | 換出前是否需要寫回磁碟 |

## 缺頁時發生什麼事？

1. 硬體發現頁不在記憶體，轉進核心。
2. 核心確認位址合法；不合法就終止程式（區段錯誤）。
3. 找一個空框，沒有的話先換出一頁。
4. 從磁碟讀入，更新頁表。
5. **重新執行**剛才那道指令，程式毫無察覺。

## 缺頁有哪幾種？

缺頁不一定代表記憶體不足，也不一定要讀磁碟：

| 種類 | 發生了什麼 | 核心怎麼做 | 代價 |
| --- | --- | --- | --- |
| 次要缺頁 | 頁已經在記憶體，或只需要一頁空白，但頁表還沒有填 | 填上頁表 | 小 |
| 主要缺頁 | 內容還在磁碟 | 讀入後再填頁表 | 大 |
| 寫入時複製 | 寫入一個共用而唯讀的頁 | 複製一份給寫入者 | 小到中 |
| 不合法的存取 | 位址不屬於這個行程，或沒有權限 | 終止程式 | 無法繼續 |

[[linux-page-fault|Linux 的缺頁處理]]說明了核心如何分辨這些情況。

# 深入分析 {#deep-dive level=4}

## TLB：把常用的對應記下來

頁表本身也在記憶體裡。如果每次存取都要先查表，至少慢一倍。處理器因此有一個小而快的快取，稱為 **TLB**，存放最近用過的對應。

設 TLB 命中率為 $h$，一次記憶體存取為 $m$，查一層頁表也是 $m$，並忽略 TLB 本身的時間，平均時間為

$$
h \cdot m + (1 - h) \cdot 2m = (2 - h) \, m
$$

命中率 99% 時只慢 1%。程式的存取集中在附近，所以命中率通常很高，這稱為**區域性**。

## 頁表太大怎麼辦？

48 位元的位址空間、4 KB 的頁，共有 $2^{36}$ 頁。每個項目 8 位元組，一張平坦的表要 512 GB。

**多層頁表**把 36 位元切成 4 段，每段 9 位元，像樹一樣逐層查。沒有用到的區域，整棵子樹都不必存在。代價是 TLB 沒命中時，要多讀好幾次記憶體。

以位址 `0x7F3A12345ABC` 為例，硬體依序這樣走：

```mermaid
flowchart TD
  A["第 1 層：第 254 項"] --> B["第 2 層：第 232 項"]
  B --> C["第 3 層：第 145 項"]
  C --> D["第 4 層：第 325 項"]
  D --> E["頁框號，接上偏移 0xABC"]
```

四層就是四次記憶體讀取，之後才讀得到真正要的資料。後面的程式可以算出同樣的四個數字。

## 頁該做多大？

許多 64 位元處理器支援不只一種頁大小。頁越大，樹就能越早結束，TLB 的每一項也能涵蓋更多記憶體：

| 頁大小 | 查幾層 | 1,500 項 TLB 能涵蓋 | 平均浪費（半頁） |
| ---: | :-: | ---: | ---: |
| 4 KB | 4 | 約 6 MB | 2 KB |
| 2 MB | 3 | 約 3 GB | 1 MB |
| 1 GB | 2 | 約 1.5 TB | 512 MB |

這裡假設三種頁都能使用 1,500 項；實際的處理器通常為 1 GB 的頁準備少得多的項目。

TLB 能涵蓋的範圍稱為 **TLB reach**。資料庫若隨機存取幾十 GB 的資料，4 KB 的頁幾乎每次都會讓 TLB 沒命中，改用大頁才有明顯改善。

大頁也有代價：

- **需要連續的實體記憶體**。系統執行久了，記憶體變得零碎，就很難找到，這由 [[linux-page-allocator|Linux 的頁配置器]]負責。
- **一次清空或複製 2 MB**，單次缺頁的停頓較長。
- **只用到一小部分時浪費很多**。

Linux 的**透明大頁**會在適合時自動使用 2 MB 的頁，程式不必修改。對延遲敏感的服務有時會選擇關閉它，應以實際量測決定。

## 缺頁有多貴？

假設記憶體存取 100 奈秒，處理一次缺頁 100 微秒，差了 1000 倍。只要每 1000 次存取發生 1 次缺頁，平均時間就約加倍。若實體記憶體連各行程正在使用的頁都裝不下，系統會忙著換頁而幾乎沒有進展，稱為**輾轉現象**（thrashing）。

# 程式實作 {#implementation level=5}

## 模擬位址轉換

```python
PAGE_BITS = 12                        # 頁大小 4096

def split(address):
    return address >> PAGE_BITS, address & ((1 << PAGE_BITS) - 1)

def translate(page_table, address):
    """回傳實體位址；頁不在記憶體時回傳 None"""
    page, offset = split(address)
    frame = page_table.get(page)
    if frame is None:
        return None
    return frame << PAGE_BITS | offset

def level_indexes(address, levels=4, bits=9):
    """多層頁表中，每一層要查的位置"""
    page = address >> PAGE_BITS
    return [page >> bits * i & ((1 << bits) - 1) for i in reversed(range(levels))]
```

```javascript
const PAGE_SIZE = 4096

const split = (address) => [Math.floor(address / PAGE_SIZE), address % PAGE_SIZE]

// 回傳實體位址；頁不在記憶體時回傳 null
function translate(pageTable, address) {
  const [page, offset] = split(address)
  const frame = pageTable.get(page)
  return frame === undefined ? null : frame * PAGE_SIZE + offset
}

// 多層頁表中，每一層要查的位置
function levelIndexes(address, levels = 4, size = 512) {
  let page = Math.floor(address / PAGE_SIZE)   // 位址超過 32 位元，不能用位元運算
  const indexes = []
  for (let i = 0; i < levels; i++) {
    indexes.unshift(page % size)
    page = Math.floor(page / size)
  }
  return indexes
}
```

`None`／`null` 代表缺頁。真實系統中這一步由硬體完成，缺頁才交給核心。

## 常見錯誤

1. **以為配置了就占用實體記憶體。** 很多系統等到第一次碰到那一頁，才真的分配。
2. **逐欄走訪以列為主的大陣列。** 每一步都跳到不同的頁，TLB 與快取頻繁失效。
3. **以為有虛擬記憶體就不怕記憶體不足。** 換頁比記憶體慢非常多。

# 延伸學習 {#beyond level=6}

## 由來

1962 年發表的 Atlas 電腦「單層儲存系統」，讓程式把磁芯記憶體與磁鼓看成同一層。Denning 在 1970 年的綜述整理了當時的理論與實務。

## 由同一套機制衍生的功能

- **寫入時複製**：`fork` 後先共用頁框並設為唯讀，有人寫入才複製。
- **記憶體對應檔案**：把檔案當成記憶體讀寫，缺頁時才載入。
- **不可執行的頁**：資料頁禁止執行，降低被植入程式碼的風險。

## 接下來可以讀什麼？

- 該把誰換出去：[[page-replacement|頁面置換]]。
- 頁裡面如何再分成小塊：[[memory-allocation|記憶體配置]]。
