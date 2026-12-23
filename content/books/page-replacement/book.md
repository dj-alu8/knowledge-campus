---
id: page-replacement
slug: page-replacement
title: "頁面置換"
englishTitle: "Page Replacement"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/memory]
tags: ["LRU","FIFO","快取","Belady 異常"]
difficulty: intermediate
summary: "比較 FIFO、LRU 與理論上最好的 OPT，並解釋為什麼給 FIFO 更多記憶體反而可能更慢。"
coreIdea: "位子滿了，要請一位離開；最好請未來最久不會回來的那一位。"
cover: { motif: dp/matrix, palette: mustard }
metadata:
  constraints: ["最佳方法需要知道未來，只能當作比較的標準","循環走訪略大於記憶體的資料時，LRU 每次都失誤"]
  applications: ["作業系統換頁","資料庫緩衝區","瀏覽器與 CDN 快取","處理器快取"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: virtual-memory, note: "缺頁與頁框的概念" }
  - { type: related, targetId: queue, note: "FIFO 就是一條佇列" }
  - { type: related, targetId: linked-list, note: "雙向鏈結串列加雜湊表可做出 O(1) 的 LRU" }
  - { type: related, targetId: hash-table, note: "快速查出某一頁在不在" }
  - { type: used-by, targetId: linux-page-reclaim, note: "Linux 記憶體不足時實際如何挑選頁" }
references:
  - { title: "A Study of Replacement Algorithms for a Virtual-Storage Computer", authors: "L. A. Belady", year: 1966, source: "IBM Systems Journal 5(2), 78–101", url: "https://doi.org/10.1147/sj.52.0078", verified: true }
  - { title: "An Anomaly in Space-Time Characteristics of Certain Programs Running in a Paging Machine", authors: "L. A. Belady, R. A. Nelson, G. S. Shedler", year: 1969, source: "Communications of the ACM 12(6), 349–353", url: "https://doi.org/10.1145/363011.363155", verified: true }
  - { title: "Evaluation Techniques for Storage Hierarchies", authors: "R. L. Mattson, J. Gecsei, D. R. Slutz, I. L. Traiger", year: 1970, source: "IBM Systems Journal 9(2), 78–117", url: "https://doi.org/10.1147/sj.92.0078", verified: true }
  - { title: "Operating Systems: Three Easy Pieces", authors: "Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau", year: 2018, source: "Arpaci-Dusseau Books", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", verified: true }
visualization: { pluginId: page-replacement, chapterId: how-it-works }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

需要的頁不在記憶體（缺頁），而所有頁框都滿了，就得挑一頁換出去。挑得好，它短期內不會再用到；挑錯了，馬上又要從磁碟讀回來。

## 三種基本方法

| 方法 | 換出誰 | 需要知道 |
| --- | --- | --- |
| FIFO | 最早進來的 | 進入順序 |
| LRU | 最久沒被用到的 | 每次使用的時間 |
| OPT | 未來最久才會再用到的 | 未來 |

OPT 做不到，但可以事後計算，用來衡量其他方法離最好還有多遠。

## 簡單範例

3 個頁框，依序存取 1、2、3、1、4、1（✕ 代表缺頁）：

| 存取 | 1 | 2 | 3 | 1 | 4 | 1 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| FIFO | ✕ | ✕ | ✕ | | ✕ | ✕ |
| LRU | ✕ | ✕ | ✕ | | ✕ | |

FIFO 在第 5 步換出 1，只因為它最早進來，下一步又馬上需要它。LRU 知道 1 剛剛用過，所以換出 2。

# 建立直覺 {#intuition level=2}

## 生活化比喻

你的書桌只放得下三本書，其他都在樓下。要拿新書時，得送走一本：

- **FIFO**：送走放最久的，即使你每天都在翻它。
- **LRU**：送走最久沒翻的。
- **OPT**：送走接下來最久用不到的，前提是你知道自己未來的計畫。

LRU 的想法是：**用過去猜未來**。剛用過的東西，很可能馬上再用。這個猜測對大多數程式都很準，因為迴圈會反覆使用同樣的資料。

## 什麼時候會猜錯？

桌子放得下 3 本，你卻輪流翻 4 本：1、2、3、4、1、2、3、4……每次需要的，恰好都是 LRU 剛送走的那一本，每一次都失誤。這時換出**最近剛用過**的反而更好。

# 運作原理 {#how-it-works level=3}

## 完整比較

存取順序 1 2 3 4 1 2 5 1 2 3 4 5，計算缺頁次數：

| 方法 | 3 個頁框 | 4 個頁框 |
| --- | :-: | :-: |
| FIFO | 9 | **10** |
| LRU | 10 | 8 |
| OPT | 7 | 6 |

FIFO 多了一個頁框，缺頁反而**變多**。這稱為 **Belady 異常**。下方的互動示範可以逐步看到原因。

## 真實系統：時鐘演算法

每次存取都記錄時間太貴。硬體只提供一個**存取位元**：頁被使用時自動設為 1。時鐘演算法把頁框排成一圈，用一根指針掃描：

1. 指到的頁，存取位元是 1：改成 0，指針前進（給它第二次機會）。
2. 是 0：換出這一頁。

最近用過的頁會被跳過，因此近似 LRU，而每次存取幾乎沒有額外成本。

# 深入分析 {#deep-dive level=4}

## 為什麼 LRU 不會有 Belady 異常？

有 $k$ 個頁框時，LRU 保留的是「最近使用的 $k$ 個不同的頁」。這個集合必定包含在「最近使用的 $k+1$ 個」之中：

$$
M_k(t) \subseteq M_{k+1}(t)
$$

所以在 $k$ 個頁框時命中的，$k+1$ 個時也一定命中，缺頁不會變多。具有這種性質的方法稱為**堆疊演算法**，OPT 也是。FIFO 沒有：頁框數不同時，換出的時機錯開，留下的集合可能互不包含。

## 為什麼 OPT 最好？

用交換論證。假設某個方法 S 在第一次與 OPT 不同時，換出了 $x$，而 OPT 換出 $y$，其中 $y$ 的下一次使用比 $x$ 晚。把 S 改成也換出 $y$、留下 $x$，之後盡量跟著原本的 S 走：$x$ 會先被用到，此時修改後的版本不缺頁；而少了 $y$ 最多在更晚的時候補一次。缺頁總數不會增加。反覆修改，就能把任何方法變成 OPT 而不變差。

## 修改過的頁

換出乾淨的頁只要丟掉；換出修改過的頁得先寫回磁碟，成本更高。因此許多系統會優先換出乾淨的頁，並在背景提早寫回。

# 程式實作 {#implementation level=5}

## 計算缺頁次數

```python
def faults(pages, frames, method):
    """method 為 'fifo'、'lru' 或 'opt'，回傳缺頁次數"""
    entered, used, count = {}, {}, 0
    for t, page in enumerate(pages):
        if page not in entered:
            count += 1
            if len(entered) == frames:
                if method == 'fifo':
                    victim = min(entered, key=entered.get)
                elif method == 'lru':
                    victim = min(entered, key=used.get)
                else:
                    victim = max(entered, key=lambda p: next_use(pages, t, p))
                del entered[victim]
            entered[page] = t
        used[page] = t                # 命中時也要更新
    return count

def next_use(pages, t, page):
    for i in range(t + 1, len(pages)):
        if pages[i] == page:
            return i
    return len(pages)                 # 不會再用到
```

```javascript
// method 為 'fifo'、'lru' 或 'opt'，回傳缺頁次數
function faults(pages, frames, method) {
  const entered = new Map()
  const used = new Map()
  let count = 0
  const nextUse = (t, page) => {
    const i = pages.indexOf(page, t + 1)
    return i === -1 ? Infinity : i    // 不會再用到
  }
  pages.forEach((page, t) => {
    if (!entered.has(page)) {
      count++
      if (entered.size === frames) {
        const score = {
          fifo: (p) => entered.get(p),
          lru: (p) => used.get(p),
          opt: (p) => -nextUse(t, p),
        }[method]
        const victim = [...entered.keys()].reduce((a, b) => (score(b) < score(a) ? b : a))
        entered.delete(victim)
      }
      entered.set(page, t)
    }
    used.set(page, t)                 // 命中時也要更新
  })
  return count
}
```

## O(1) 的 LRU

上面每次換出都掃描所有頁框，適合教學。真正的快取用[[hash-table|雜湊表]]找到節點，再用雙向[[linked-list|鏈結串列]]維持使用順序：用到就移到最前面，要換出就取最後面。Python 的 `OrderedDict` 與 JavaScript 的 `Map` 都保留插入順序，刪除再插入就等於移到最後。

## 常見錯誤

1. **命中時忘記更新使用時間。** LRU 會退化成 FIFO。
2. **以為記憶體越多一定越快。** 對 FIFO 未必。
3. **用 LRU 快取一次性的大量掃描。** 真正常用的資料會被沖掉。

# 延伸學習 {#beyond level=6}

## 比較

| 方法 | 優點 | 缺點 |
| --- | --- | --- |
| FIFO | 最簡單 | 忽略使用情形，有 Belady 異常 |
| LRU | 符合區域性，沒有異常 | 精確記錄成本高，怕循環掃描 |
| 時鐘 | 便宜，接近 LRU | 只知道「最近有沒有用過」 |
| LFU | 保留用得最頻繁的 | 過去很熱門的資料可能一直占位 |
| OPT | 缺頁最少 | 需要知道未來 |

## 不只用在作業系統

網頁快取、資料庫緩衝區與 CDN 都面對同一個問題，只是「頁」換成網頁、資料區塊或影片。

## 接下來可以讀什麼？

- [[virtual-memory|虛擬記憶體]]：缺頁是怎麼觸發的。
- [[hash-table|雜湊表]]：快取背後的查詢結構。
