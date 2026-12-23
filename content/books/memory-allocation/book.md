---
id: memory-allocation
slug: memory-allocation
title: "動態記憶體配置"
englishTitle: "Dynamic Memory Allocation"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/memory]
tags: ["malloc","碎片","夥伴系統","首次適配"]
difficulty: intermediate
summary: "malloc 背後的工作：從空閒清單挑一塊、切割、歸還時合併。夥伴系統以 2 的冪次簡化合併。"
coreIdea: "把一大片空間切給大小不一的請求，並在歸還時盡量拼回大塊。"
cover: { motif: structure, palette: terracotta }
metadata:
  constraints: ["沒有一種配置法能避免所有碎片","已交出去的區塊不能搬動"]
  applications: ["C 的 malloc 與 free","核心的頁框配置","遊戲與嵌入式系統的記憶體池"]
  implementations: [python, javascript]
relationships:
  - { type: related, targetId: linked-list, note: "空閒區塊常串成鏈結串列" }
  - { type: related, targetId: virtual-memory, note: "向核心要到的是整頁，再由配置器細分" }
  - { type: related, targetId: dynamic-array, note: "擴充容量時需要重新配置" }
  - { type: used-by, targetId: linux-page-allocator, note: "核心以夥伴系統配置連續的頁" }
  - { type: used-by, targetId: linux-slab, note: "核心如何配置小物件" }
references:
  - { title: "A Fast Storage Allocator", authors: "Kenneth C. Knowlton", year: 1965, source: "Communications of the ACM 8(10), 623–624", url: "https://doi.org/10.1145/365628.365655", verified: true }
  - { title: "Dynamic Storage Allocation: A Survey and Critical Review", authors: "Paul R. Wilson, Mark S. Johnstone, Michael Neely, David Boles", year: 1995, source: "Lecture Notes in Computer Science (IWMM 95), 1–116", url: "https://doi.org/10.1007/3-540-60368-9_19", verified: true }
  - { title: "Operating Systems: Three Easy Pieces", authors: "Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau", year: 2018, source: "Arpaci-Dusseau Books", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

程式執行中隨時會說「給我 100 位元組」、「這塊用完了」。負責處理的是**配置器**，它要在一大片空間裡記住哪裡是空的，並快速找到合適的位置。

這片空間叫做**堆積**（heap）。它和[[binary-heap|二元堆積]]只是名稱相同，兩者無關。

## 難在哪裡？

- 大小不一，順序無法預料。
- 交出去的區塊**不能搬動**，因為程式手上拿著它的位址。
- 用久了會出現**碎片**：

| 位址 | 0–29 | 30–49 | 50–69 | 70–99 |
| --- | :-: | :-: | :-: | :-: |
| 狀態 | 空閒 30 | 使用中 | 使用中 | 空閒 30 |

空閒共 60，但請求一塊連續的 40 會失敗。

# 建立直覺 {#intuition level=2}

## 生活化比喻

路邊停車沒有畫格子。車子長短不一，來來去去之後，車與車之間留下許多半台車的空隙。空隙加起來夠停三台，卻一台也停不進去。這是**外部碎片**。

如果畫成固定大小的格子，任何空格都能停任何一台車，但小車占用大格，格內的空間就浪費了。這是**內部碎片**。

配置器的設計，就是在這兩種浪費與速度之間取捨。

## 該停哪個空位？

- **首次適配**：第一個停得下的就停，找得快。
- **最佳適配**：找剛剛好的，看似節省，卻容易留下很多小到沒用的空隙。

# 運作原理 {#how-it-works level=3}

## 空閒清單

配置器記錄每塊空閒區的起點與長度：

1. **配置**：找一塊夠大的；若太大就切開，剩下的留在清單。
2. **釋放**：放回清單，並檢查前後是否也是空的，是就**合併**。

合併很重要。若不做，空間會越切越碎，再也拼不回來。

## 夥伴系統

所有區塊大小都是 2 的冪次。要 100 就給 128。沒有 128 的空塊時，把 256 對半切成兩個「夥伴」。

總共 1024，依序執行：

| 操作 | 結果 |
| --- | --- |
| 要 100（給 128） | 1024 → 512 → 256 → 128，得到位址 0 |
| 要 240（給 256） | 得到位址 256 |
| 要 60（給 64） | 切開 128–255，得到位址 128 |
| 釋放位址 128 | 與 192 合併成 128 大小；它的夥伴 0 仍在使用，停止 |

大小為 $s$、位址為 $a$ 的區塊，夥伴位址是 $a \oplus s$（XOR），一次運算就能找到。

# 深入分析 {#deep-dive level=4}

## 夥伴為什麼就是 XOR？

大小 $s = 2^k$ 的區塊，起點必為 $s$ 的倍數。把 $2s$ 的區塊切成兩半，起點分別是 $a$ 與 $a + s$，兩者只有第 $k$ 個位元不同，所以翻轉那個位元就得到對方。

## 夥伴系統的浪費

請求大小 $n$ 時，給出的是不小於 $n$ 的最小 2 的冪次，因此不到 $2n$，內部浪費少於一半。換來的是配置與釋放最多只需切割或合併 $O(\log N)$ 次，$N$ 為總大小與最小區塊的比值。

## 哪一種適配比較好？

沒有定論。對任何一種策略，都能設計出讓它表現很差的請求順序。Wilson 等人 1995 年的綜述指出，真實程式的行為有規律，用完全隨機的請求做模擬可能得到誤導的結論。

## 現代做法：依大小分類

常見的小尺寸各自準備一串同樣大小的格子。配置只要從對應的串取下一格，接近 $O(1)$，也幾乎沒有外部碎片。為了讓多執行緒不必搶同一把鎖，現代配置器還讓每條執行緒保有自己的一小份。

# 程式實作 {#implementation level=5}

## 首次適配與合併

```python
class Heap:
    """首次適配配置器，free 為 [起點, 長度] 的清單"""
    def __init__(self, size):
        self.free = [[0, size]]
        self.used = {}

    def malloc(self, size):
        for i, (start, length) in enumerate(self.free):
            if length >= size:
                if length == size:
                    self.free.pop(i)
                else:
                    self.free[i] = [start + size, length - size]   # 切割
                self.used[start] = size
                return start
        return None                   # 沒有夠大的連續空間

    def release(self, start):
        self.free.append([start, self.used.pop(start)])
        self.free.sort()
        merged = []
        for block in self.free:
            if merged and merged[-1][0] + merged[-1][1] == block[0]:
                merged[-1][1] += block[1]                          # 與前一塊合併
            else:
                merged.append(block)
        self.free = merged

def buddy_of(address, size):
    return address ^ size
```

```javascript
// 首次適配配置器，free 為 [起點, 長度] 的清單
class Heap {
  constructor(size) {
    this.free = [[0, size]]
    this.used = new Map()
  }

  malloc(size) {
    const i = this.free.findIndex(([, length]) => length >= size)
    if (i === -1) return null         // 沒有夠大的連續空間
    const [start, length] = this.free[i]
    if (length === size) this.free.splice(i, 1)
    else this.free[i] = [start + size, length - size]   // 切割
    this.used.set(start, size)
    return start
  }

  release(start) {
    if (!this.used.has(start)) throw new Error('not allocated')
    this.free.push([start, this.used.get(start)])
    this.used.delete(start)
    this.free.sort((a, b) => a[0] - b[0])
    const merged = []
    for (const block of this.free) {
      const last = merged.at(-1)
      if (last && last[0] + last[1] === block[0]) last[1] += block[1]   // 與前一塊合併
      else merged.push(block)
    }
    this.free = merged
  }
}

const buddyOf = (address, size) => address ^ size
```

空閒清單以位址排序，釋放時只要看前後兩塊能不能接上。

## 常見錯誤

1. **洩漏**：忘記釋放，長時間執行後記憶體耗盡。
2. **釋放後仍使用**：那塊可能已經給了別人，會改壞不相干的資料。
3. **重複釋放**：同一塊出現在清單兩次，之後會同時交給兩個人。
4. **越界寫入**：許多配置器把管理資料放在區塊旁邊，寫過頭會破壞它。

具有垃圾回收的語言能避免後三項的大部分，但仍可能因為保留不再需要的參照而洩漏。

# 延伸學習 {#beyond level=6}

## 比較

| 方法 | 內部碎片 | 外部碎片 | 速度 |
| --- | --- | --- | --- |
| 首次適配 | 少 | 有 | 需要搜尋 |
| 最佳適配 | 少 | 有，常留下小碎塊 | 需要搜尋或排序結構 |
| 夥伴系統 | 較多（不到一半） | 有 | $O(\log N)$ |
| 依大小分類 | 少到中等 | 很少 | 接近 $O(1)$ |

## 什麼時候自己管理？

若大量物件大小相同且一起消失，例如處理一次請求的暫存資料，可以先要一大塊、依序往後切，最後整塊歸還。這稱為 arena 或記憶體池，又快又不會逐一洩漏。

## 接下來可以讀什麼？

- 配置器的空間從哪裡來：[[virtual-memory|虛擬記憶體]]。
- 串起空閒區塊的結構：[[linked-list|鏈結串列]]。
