---
id: linux-page-cache
slug: linux-page-cache
title: "Linux：分頁快取、預讀與寫回"
englishTitle: "Linux: The Page Cache, Readahead and Writeback"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-io, operating-system/linux-memory]
tags: ["Linux","分頁快取","folio","預讀","寫回"]
difficulty: intermediate
summary: "讀 v7.4 的 mm/filemap.c 與 mm/readahead.c：一次 read 如何命中快取、預讀視窗如何倍增，以及改過的資料何時才真的寫到磁碟。"
coreIdea: "讀過的檔案留在記憶體；發現你在循序讀就提前多讀，寫入則先記著、稍後成批寫回。"
cover: { motif: dp/subarray, palette: sky }
metadata:
  constraints: ["write 成功不代表資料已在磁碟上","預讀對隨機存取沒有幫助"]
  applications: ["一般檔案的讀寫","mmap 檔案對應","資料庫選擇 O_DIRECT 的理由"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-vfs, note: "read 如何走到這裡" }
  - { type: prerequisite, targetId: virtual-memory, note: "頁的概念" }
  - { type: related, targetId: linux-page-reclaim, note: "記憶體不足時優先丟掉乾淨的頁" }
  - { type: related, targetId: linux-page-fault, note: "mmap 的檔案頁由分頁錯誤取得" }
  - { type: related, targetId: linux-io-uring, note: "非同步讀取也經過這裡" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "Overview of the Linux Virtual File System", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/filesystems/vfs.html", verified: true }
  - { title: "Operating Systems: Three Easy Pieces", authors: "Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau", year: 2018, source: "Arpaci-Dusseau Books", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

磁碟比記憶體慢很多，所以核心把讀過的檔案內容留在記憶體，稱為**分頁快取**。同一份檔案不論被幾個行程開啟，也不論用 `read` 還是 `mmap`，快取都只有一份。

## 三件事

| 動作 | 核心的做法 |
| --- | --- |
| 讀 | 有快取就直接複製給程式 |
| 循序讀 | 猜你會繼續讀，提前向磁碟要後面的內容 |
| 寫 | 只改快取並標記為**髒**，稍後再寫回 |

這就是為什麼第二次讀大檔案快得多，也是為什麼突然斷電可能遺失剛寫入的資料。

# 建立直覺 {#intuition level=2}

## 生活化比喻

圖書館員幫你從倉庫取書：

- 看過的書先放在櫃台後的架上，下次馬上拿給你（快取）。
- 你依序借了第 1、2 冊，館員便先把 3 到 6 冊搬來；你繼續看，他下次就搬更多（預讀）。
- 你交回的筆記先堆在籃子裡，滿了或放太久才一起送回倉庫（寫回）。

## 用什麼結構找頁？

每個檔案有一個 [`address_space`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs.h#L472)，其中的 `i_pages` 是一棵 XArray：以頁編號為索引的多層陣列，概念與[[trie|字典樹]]相同。

快取的單位是 **folio**：一頁或連續的 $2^k$ 頁。以較大的單位管理，清單更短、更新計數的次數也更少。

# 運作原理 {#how-it-works level=3}

## 讀取的流程

[`filemap_read`](https://elixir.bootlin.com/linux/v7.4/source/mm/filemap.c#L2816) 反覆做兩件事：取得一批 folio，再把內容複製給程式。取得的過程在 [`filemap_get_pages`](https://elixir.bootlin.com/linux/v7.4/source/mm/filemap.c#L2715)：

```c
/* mm/filemap.c:2715 · Linux v7.4 · GPL-2.0 */
	filemap_get_read_batch(mapping, index, last_index - 1, fbatch);
	if (!folio_batch_count(fbatch)) {
/* … */
		page_cache_sync_ra(&ractl, last_index - index);
/* … */
	}
/* … */
	folio = fbatch->folios[folio_batch_count(fbatch) - 1];
	if (folio_test_readahead(folio)) {
		err = filemap_readahead(iocb, filp, mapping, folio, last_index);
```

1. 先查快取，有就直接用。
2. 沒有 → 觸發**同步預讀**，連同後面幾頁一起讀。
3. 取得的最後一個 folio 帶有預讀標記 → 趁程式還在處理前面的資料，觸發**非同步預讀**。
4. 內容還沒到齊 → 等待。

## 預讀視窗如何成長？

第一次由 [`get_init_ra_size`](https://elixir.bootlin.com/linux/v7.4/source/mm/readahead.c#L390) 決定，之後由 [`get_next_ra_size`](https://elixir.bootlin.com/linux/v7.4/source/mm/readahead.c#L408) 決定：

```c
/* mm/readahead.c:408 · Linux v7.4 · GPL-2.0 */
	unsigned long cur = ra->size;

	if (cur < max / 16)
		return 4 * cur;
	if (cur <= max / 2)
		return 2 * cur;
	return max;
```

也就是起初放大 4 倍，接近上限後改為 2 倍，最後停在上限。上限來自裝置設定 `read_ahead_kb`，常見的預設值是 128 KiB，也就是 32 頁。

讀取 1 頁時，視窗依序是 4、8、16、32、32……頁。

# 深入分析 {#deep-dive level=4}

## 預讀標記放在哪裡？

若等整個視窗用完才讀下一批，程式一定會停下來等。因此核心在視窗中間的某一頁放一個標記；讀到它時，下一批就開始傳輸。理想情況下，資料總是在需要之前到達，程式完全感覺不到磁碟。

不是循序讀取時，視窗不會成長；若一段都不連續，只讀要求的部分，避免浪費。

## 寫入：先標記，再寫回

[`generic_perform_write`](https://elixir.bootlin.com/linux/v7.4/source/mm/filemap.c#L4379) 把內容複製進快取、標記為髒就返回。真正寫到磁碟的時機有：

| 時機 | 預設值 |
| --- | --- |
| 髒資料放太久 | 30 秒 |
| 回寫執行緒定期檢查 | 每 5 秒 |
| 髒資料超過背景比例 | 可用記憶體的 10% |
| 超過硬性比例，寫入的程式必須放慢等待 | 可用記憶體的 20% |
| 程式要求 | `fsync` |

延後寫回有兩個好處：短時間內重複修改只需寫一次；相鄰的修改可以合併成一次大的寫入。負責的函式是 [`wb_workfn`](https://elixir.bootlin.com/linux/v7.4/source/fs/fs-writeback.c#L2506)。

## 要多可靠，就要多明確

`fsync` 返回之後，資料才保證已送到儲存裝置。更新重要檔案的常見做法是：寫到暫存檔 → `fsync` → `rename` 取代原檔 → 對目錄 `fsync`。

## 不想留在快取時

- `O_DIRECT`：繞過快取。資料庫有自己的快取，不需要兩份。
- `RWF_DONTCACHE`：仍經過快取，但用完就丟，適合一次性地掃過大檔案。

# 程式實作 {#implementation level=5}

## 計算預讀視窗

兩個函式與核心相同，單位是頁：

```python
def init_size(size, limit):
    new = 1 << (size - 1).bit_length()           # 進位到 2 的次方
    if new <= limit // 32:
        return new * 4
    if new <= limit // 4:
        return new * 2
    return limit

def next_size(cur, limit):
    if cur < limit // 16:
        return 4 * cur
    if cur <= limit // 2:
        return 2 * cur
    return limit

def windows(request, limit, count):
    sizes = [init_size(request, limit)]
    while len(sizes) < count:
        sizes.append(max(sizes[-1], next_size(sizes[-1], limit)))
    return sizes
```

```javascript
function initSize(size, limit) {
  const next = 2 ** Math.ceil(Math.log2(size))   // 進位到 2 的次方
  if (next <= Math.floor(limit / 32)) return next * 4
  if (next <= Math.floor(limit / 4)) return next * 2
  return limit
}

function nextSize(cur, limit) {
  if (cur < Math.floor(limit / 16)) return 4 * cur
  if (cur <= Math.floor(limit / 2)) return 2 * cur
  return limit
}

function windows(request, limit, count) {
  const sizes = [initSize(request, limit)]
  while (sizes.length < count) sizes.push(Math.max(sizes.at(-1), nextSize(sizes.at(-1), limit)))
  return sizes
}
```

## 常見錯誤

1. **`write` 成功就當作已經存檔。** 需要持久保證時必須 `fsync` 並檢查回傳值。
2. **第二次測試磁碟速度時沒有排除快取。** 量到的其實是記憶體速度。
3. **為了隨機存取把 `read_ahead_kb` 調大。** 只會讀進更多用不到的資料；應該用 `posix_fadvise(POSIX_FADV_RANDOM)` 關閉。

# 延伸學習 {#beyond level=6}

## 觀察

- `free` 的 `buff/cache` 欄位：主要就是分頁快取。
- `/proc/meminfo` 的 `Dirty` 與 `Writeback`：等待寫回與正在寫回的數量。
- `/proc/sys/vm/dirty_*`：上表中的各項門檻。

## 接下來可以讀什麼？

- 快取太大時如何縮小：[[linux-page-reclaim|記憶體回收]]。
- 不想等待磁碟時：[[linux-io-uring|io_uring]]。
