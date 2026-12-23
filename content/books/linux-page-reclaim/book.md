---
id: linux-page-reclaim
slug: linux-page-reclaim
title: "Linux：記憶體回收與 OOM"
englishTitle: "Linux: Memory Reclaim and the OOM Killer"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-memory]
tags: ["Linux","kswapd","MGLRU","swap","OOM"]
difficulty: advanced
summary: "讀 v7.4 的 mm/vmscan.c：何時開始回收、多世代 LRU 如何決定丟掉誰，以及無計可施時 OOM killer 怎麼選擇。"
coreIdea: "把頁分成幾個世代，從最老的一代開始淘汰；若淘汰錯了，就依再次讀回的比例修正。"
cover: { motif: sorting/bars, palette: terracotta }
metadata:
  constraints: ["多世代 LRU 是編譯選項，也可以在執行時切換，舊的 active/inactive 清單仍然存在","精確的 LRU 成本過高，這裡一律是近似"]
  applications: ["理解 free 的輸出","調整 swappiness","為服務設定記憶體上限"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: page-replacement, note: "LRU 與時鐘演算法" }
  - { type: prerequisite, targetId: linux-page-allocator, note: "水位線決定何時開始" }
  - { type: related, targetId: linux-page-cache, note: "被淘汰的檔案頁來自這裡" }
  - { type: related, targetId: linux-cgroups, note: "每個群組可以各自回收" }
  - { type: related, targetId: linux-page-fault, note: "淘汰後再次使用會產生分頁錯誤" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "A Study of Replacement Algorithms for a Virtual-Storage Computer", authors: "L. A. Belady", year: 1966, source: "IBM Systems Journal 5(2), 78–101", url: "https://doi.org/10.1147/sj.52.0078", verified: true }
  - { title: "Multi-generational LRU: the next generation", authors: "Jonathan Corbet", year: 2021, source: "LWN.net", url: "https://lwn.net/Articles/856931/", verified: true }
  - { title: "Multi-Gen LRU", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/mm/multigen_lru.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

空閒的記憶體等於浪費，所以 Linux 會盡量拿來快取檔案。代價是新的需求來時，必須有人騰出空間，這就是**回收**。

不同的頁，丟掉的成本不同：

| 頁的種類 | 怎麼丟 |
| --- | --- |
| 乾淨的檔案頁 | 直接丟，需要時再讀 |
| 改過的檔案頁 | 先寫回磁碟 |
| 匿名頁（堆積、堆疊） | 寫到 swap；沒有 swap 就不能丟 |

## 誰來做？

- **背景**：每個記憶體節點有一個 [`kswapd`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L7649)，低於 low 水位時醒來，補到 high 為止。
- **直接回收**：來不及時，配置記憶體的程式自己動手，見 [`try_to_free_pages`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L6974)。這時程式會感到卡頓。

# 建立直覺 {#intuition level=2}

## 生活化比喻

整理冰箱時，你不會記得每樣東西上次是何時拿的，但可以用**批次標籤**：每隔一陣子換一種顏色的貼紙，之後用過的東西都換上新顏色。需要空間時，從最舊顏色的開始丟。

這就是**多世代 LRU**（MGLRU）。它不追蹤精確的順序，只分成最多四個世代：

```mermaid
flowchart LR
  N["最新<br/>max_seq"] --- A["第 7 代"] --- B["第 6 代"] --- C["第 5 代"] --- O["最老<br/>min_seq"]
  O --> E["淘汰"]
```

## 處理器如何告訴核心哪些頁用過？

分頁表的每個項目有一個 accessed 位元，存取時由硬體設定。核心定期檢查並清除它：再次被設定，就表示這段時間用過。

# 運作原理 {#how-it-works level=3}

## 老化與淘汰

兩個計數器構成一個滑動視窗：

- **老化**：[`inc_max_seq`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L4187) 開啟新的世代，把用過的頁移進來。
- **淘汰**：從 `min_seq` 那一代取頁。整代清空後，`min_seq` 加一。

世代編號不斷增加，但陣列只有四格，所以位置是編號除以 4 的餘數。

## 淘汰前再看一眼

[`sort_folio`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L4827) 檢查最老一代中的每一頁：

1. 其實已經被移到較新的世代 → 放到正確的清單。
2. 透過 `read` 使用過很多次、屬於受保護的層級 → 移到較新的世代。
3. 其餘的才真的淘汰。

第 1 點說明清單是**延後整理**的：頁被使用時只更新標記，不立刻搬移，省下大量鎖的競爭。

# 深入分析 {#deep-dive level=4}

## 用回授決定丟誰

LRU 有兩個難題：該丟檔案頁還是匿名頁？只用過幾次的頁要不要保護？固定的規則總有不適合的情況。

MGLRU 觀察**再次讀回率**：丟掉之後又很快讀回來的比例。某一類的比例高，代表丟錯了，之後就多保護它：

- [`get_type_to_scan`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L4995) 比較檔案與匿名兩類，並以 `swappiness`（預設 60）調整權重。
- [`get_tier_idx`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L4975) 比較各層級，決定保護到哪一層。頁依使用次數的對數分成最多四個層級。

這是一種回授控制，與空調依室溫調整輸出相同。

## 為什麼不能完全照 LRU？

LRU 在循環讀取一份略大於記憶體的資料時會全部失誤，見[[page-replacement|頁面置換]]。知道剛丟掉的頁又回來了，核心就能發現自己處於這種情況。

## 走投無路：OOM killer

回收與壓縮都失敗時，[`out_of_memory`](https://elixir.bootlin.com/linux/v7.4/source/mm/oom_kill.c#L1096) 選出一個行程結束掉。評分方法很直接：

```c
/* mm/oom_kill.c:199 · Linux v7.4 · GPL-2.0 */
	points = get_mm_rss_sum(p->mm) + get_mm_counter_sum(p->mm, MM_SWAPENTS) +
		mm_pgtables_bytes(p->mm) / PAGE_SIZE;
	task_unlock(p);
/* … */
	adj *= totalpages / OOM_SCORE_ADJ_MAX;
	points += adj;
```

也就是「實際占用的頁 + 換出的頁 + 分頁表」，再加上管理者設定的調整值。`oom_score_adj` 為 −1000 時永不選中。分數與「誰造成問題」無關，只看**誰放掉最多記憶體**。

## 兩套清單並存

沒有啟用 MGLRU 時，使用較早的 active 與 inactive 兩份清單。[`shrink_node`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L6464) 的開頭就是這個分岔。可以由 `/sys/kernel/mm/lru_gen/enabled` 查看與切換。

# 程式實作 {#implementation level=5}

## 模擬世代

依序處理存取；記憶體滿了就從最老的世代淘汰，每 `period` 次存取開啟新世代：

```python
def mglru(accesses, frames, period, max_gens=4):
    gen, max_seq, evicted, misses = {}, 0, [], 0
    for i, page in enumerate(accesses):
        if i and i % period == 0:                    # 老化：開啟新世代
            max_seq += 1
            for p in gen:                            # 視窗只有四代
                gen[p] = max(gen[p], max_seq - max_gens + 1)
        if page not in gen:
            misses += 1
            if len(gen) == frames:
                victim = min(gen, key=lambda p: gen[p])   # 最老一代中最早放入的
                del gen[victim]
                evicted.append(victim)
        gen[page] = max_seq                          # 只改標記，不移動
    return [misses, "".join(evicted)]
```

```javascript
function mglru(accesses, frames, period, maxGens = 4) {
  const gen = new Map(), evicted = []
  let maxSeq = 0, misses = 0
  ;[...accesses].forEach((page, i) => {
    if (i && i % period === 0) {                     // 老化：開啟新世代
      maxSeq++
      for (const [p, g] of gen) gen.set(p, Math.max(g, maxSeq - maxGens + 1))   // 視窗只有四代
    }
    if (!gen.has(page)) {
      misses++
      if (gen.size === frames) {
        let victim = null                            // 最老一代中最早放入的
        for (const [p, g] of gen) if (victim === null || g < gen.get(victim)) victim = p
        gen.delete(victim)
        evicted.push(victim)
      }
    }
    gen.set(page, maxSeq)                            // 只改標記，不移動
  })
  return [misses, evicted.join('')]
}
```

## 常見錯誤

1. **看到 `free` 很小就以為記憶體不足。** 該看的是 `available`，它包含可以立刻回收的快取。
2. **為了效能把 swap 關掉。** 沒有 swap 時匿名頁完全不能回收，壓力會全部落在檔案快取，反而可能更卡。
3. **定期執行 `drop_caches`。** 只會丟掉有用的快取，之後得重新讀取。

# 延伸學習 {#beyond level=6}

## 觀察

- `/proc/pressure/memory`：有多少時間因為等記憶體而停頓。它比空閒量更能反映問題。
- `/proc/vmstat` 的 `workingset_refault_*`：丟掉又讀回的次數。
- `vmstat 1` 的 `si`、`so`：swap 進出量。

## 接下來可以讀什麼？

- 只限制某一組程式：[[linux-cgroups|cgroup 的記憶體控制]]。
- 檔案頁如何產生與寫回：[[linux-page-cache|分頁快取]]。
