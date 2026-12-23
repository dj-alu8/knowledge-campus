---
id: linux-page-fault
slug: linux-page-fault
title: "Linux：分頁錯誤的處理"
englishTitle: "Linux: Handling a Page Fault"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-memory]
tags: ["Linux","分頁錯誤","寫入時複製","VMA","分頁表"]
difficulty: advanced
summary: "讀 v7.4 的 mm/memory.c：處理器找不到對應時，核心如何判斷這是合法的第一次使用、寫入時複製、已換出的頁，還是程式錯誤。"
coreIdea: "配置記憶體時只記下承諾；第一次真的碰到時，才由分頁錯誤決定要給哪一頁。"
cover: { motif: structure, palette: sky }
metadata:
  constraints: ["以四層或五層分頁表、4 KiB 頁為例","省略大頁與 userfaultfd 的細節"]
  applications: ["理解 RSS 與 VSZ 的差別","fork 為什麼快","排查 segmentation fault"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: virtual-memory, note: "位址轉換與分頁表的概念" }
  - { type: prerequisite, targetId: linux-kernel, note: "核心的整體位置" }
  - { type: related, targetId: linux-process, note: "fork 靠寫入時複製延後複製" }
  - { type: related, targetId: linux-page-allocator, note: "需要新的一頁時向它要" }
  - { type: related, targetId: linux-page-cache, note: "檔案對應的頁從這裡取得" }
  - { type: related, targetId: linux-page-reclaim, note: "被換出的頁再次使用時會走到這裡" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "Virtual Memory", authors: "Peter J. Denning", year: 1970, source: "ACM Computing Surveys 2(3), 153–189", url: "https://doi.org/10.1145/356571.356573", verified: true }
  - { title: "Page Tables", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/mm/page_tables.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

`malloc` 或 `mmap` 成功時，核心通常**還沒有給任何實體記憶體**，只記下「這段位址可以用」。程式第一次存取時，處理器在分頁表中找不到對應，觸發**分頁錯誤**，核心才真正處理。

所以分頁錯誤大多不是錯誤，而是延後工作的手段。

## 六種結果

| 情況 | 處理方式 |
| --- | --- |
| 匿名記憶體，第一次讀取 | 對應到共用的零頁 |
| 匿名記憶體，第一次寫入 | 給一張清為零的新頁 |
| 檔案對應 | 從分頁快取取得 |
| 已換出 | 從 swap 讀回來 |
| 寫入唯讀的共享頁 | 複製一份（寫入時複製） |
| 位址不合法 | 送出 `SIGSEGV` |

# 建立直覺 {#intuition level=2}

## 生活化比喻

旅館接受訂房時，不會立刻分配房號，只在訂房簿寫下「這位客人可以使用 100 間」。客人真的走到門口時，櫃台才：

1. 翻訂房簿，確認他真的有訂（查 VMA）。
2. 沒訂的請出去（`SIGSEGV`）。
3. 有訂的，找一間空房並把房號寫在鑰匙卡上（填分頁表）。

如果客人只是來看看，還沒有要放東西，就先帶他去一間共用的空樣品房（零頁）。

## 兩種資料結構

- **VMA**（`struct vm_area_struct`）：訂房簿的一行，記錄一段連續位址、權限與背後的檔案。
- **分頁表**：實際的房號對照，四層或五層，每層用 9 個位元選一格。

| 位元 | 47–39 | 38–30 | 29–21 | 20–12 | 11–0 |
| --- | :-: | :-: | :-: | :-: | :-: |
| 用途 | PGD | PUD | PMD | PTE | 頁內位移 |

# 運作原理 {#how-it-works level=3}

## 從例外到處理函式

1. [`exc_page_fault`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/mm/fault.c#L1492) 從 CR2 暫存器讀出出錯的位址。
2. [`do_user_addr_fault`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/mm/fault.c#L1216) 把硬體給的錯誤碼換成旗標：是寫入嗎？是執行指令嗎？來自使用者模式嗎？
3. [`lock_vma_under_rcu`](https://elixir.bootlin.com/linux/v7.4/source/mm/mmap_lock.c#L322) 找到包含該位址的 VMA。
4. 檢查權限後，[`handle_mm_fault`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L6976) 往下走分頁表，缺少的中間層順便配置。

## 決定屬於哪一種

走到最後一層後，[`handle_pte_fault`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L6648) 依序判斷：

```c
/* mm/memory.c:6648 · Linux v7.4 · GPL-2.0 */
	if (!vmf->pte)
		return do_pte_missing(vmf);

	if (!pte_present(vmf->orig_pte))
		return do_swap_page(vmf);
```

- 項目是空的 → [`do_pte_missing`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L4795)，再分成匿名與檔案兩種。
- 項目有內容但不在記憶體 → [`do_swap_page`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L5004)。
- 項目存在，但寫入被禁止 → [`do_wp_page`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L4480)。

處理完後**重新執行同一條指令**，這次就會成功。程式完全不會察覺。

# 深入分析 {#deep-dive level=4}

## 寫入時複製，但能不複製就不複製

`fork` 之後，父子行程的匿名頁都改成唯讀並共用。任何一方寫入時進入 `do_wp_page`：

```c
/* mm/memory.c:4480 · Linux v7.4 · GPL-2.0 */
	if (folio && folio_test_anon(folio) &&
	    (PageAnonExclusive(vmf->page) || wp_can_reuse_anon_folio(folio, vma))) {
		if (!PageAnonExclusive(vmf->page))
			SetPageAnonExclusive(vmf->page);
```

若這一頁**已經只屬於自己**（例如另一方已經結束或複製走了），就直接改回可寫，省下一次複製。否則由 [`wp_page_copy`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L4077) 配置新頁、複製內容、換掉分頁表項目。

`PageAnonExclusive` 這個標記讓核心不必只靠參考計數猜測，避免在有人暫時引用該頁時判斷錯誤。

## 不再搶同一把大鎖

過去每次分頁錯誤都要取得整個位址空間的 `mmap_lock`，多執行緒程式會在此排隊。現在先走每個 VMA 自己的鎖：在 RCU 保護下從 maple tree 找到 VMA，只鎖住它。只有找不到或鎖失敗時，才退回使用 `mmap_lock`，見 `do_user_addr_fault` 的後半段。

## 一次多給幾頁

對檔案的讀取錯誤，[`do_fault_around`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L6073) 會把附近**已經在分頁快取中**的頁一起對應好，預設範圍為 64 KiB，因為程式很可能接著使用它們。

## 次要錯誤與主要錯誤

不需要讀取磁碟的稱為次要（minor）錯誤，通常不到一微秒至數微秒；需要讀取的稱為主要（major）錯誤，由儲存裝置的速度決定。實際數字依硬體而定。

# 程式實作 {#implementation level=5}

## 拆解位址與判斷種類

`indices` 把 48 位元的虛擬位址拆成四層索引與頁內位移；`classify` 依照 `handle_pte_fault` 的順序判斷：

```python
def indices(addr):
    """四層索引與頁內位移"""
    return [addr >> s & 511 for s in (39, 30, 21, 12)] + [addr & 4095]

def classify(vma, pte, write):
    if vma is None or (write and not vma["write"]):
        return "SIGSEGV"
    if pte is None:                                 # do_pte_missing
        if vma["file"]:
            return "page cache"
        return "zeroed page" if write else "zero page"
    if not pte["present"]:
        return "swap in"                            # do_swap_page
    if write and not pte["write"]:                  # do_wp_page
        return "reuse" if pte["exclusive"] else "copy"
    return "retry"
```

```javascript
// 四層索引與頁內位移；位址超過 32 位元，所以用 BigInt
function indices(addr) {
  const a = BigInt(addr)
  return [39n, 30n, 21n, 12n].map((s) => Number((a >> s) & 511n)).concat(Number(a & 4095n))
}

function classify(vma, pte, write) {
  if (!vma || (write && !vma.write)) return 'SIGSEGV'
  if (!pte) {                                       // do_pte_missing
    if (vma.file) return 'page cache'
    return write ? 'zeroed page' : 'zero page'
  }
  if (!pte.present) return 'swap in'                // do_swap_page
  if (write && !pte.write) return pte.exclusive ? 'reuse' : 'copy'   // do_wp_page
  return 'retry'
}
```

## 常見錯誤

1. **以為 `malloc` 成功就一定有記憶體。** Linux 允許過度承諾，真正不足時要到使用時才會發現，見[[linux-page-reclaim|記憶體回收與 OOM]]。
2. **只看 VSZ 判斷用量。** VSZ 是承諾，RSS 才是已對應的實體頁，而且共享頁會重複計算。
3. **在延遲敏感的程式中忽略第一次使用的成本。** 可以用 `MAP_POPULATE` 或 `mlock` 事先準備好。

# 延伸學習 {#beyond level=6}

## 觀察

- `/proc/<pid>/maps` 列出所有 VMA，`smaps` 還會列出每段實際占用多少。
- `/usr/bin/time -v` 會顯示次要與主要錯誤的次數。
- `perf trace -F all` 可以看見每一次分頁錯誤，見[[linux-perf|perf]]。

## 接下來可以讀什麼？

- 新的一頁從哪裡來：[[linux-page-allocator|頁配置器]]。
- 沒有空頁時怎麼辦：[[linux-page-reclaim|記憶體回收]]。
